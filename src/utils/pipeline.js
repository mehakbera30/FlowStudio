import {prepare,tools} from './prep.js'
import { getLayers } from './workflow.js'
import { isTrigger, catalog } from '../data/catalog.js'
import { table, example, number, evaluate, defaultGroup, splitRows, unary } from './records.js'

export const samples = {
  customers:table([['Name','Email'],...[' Aditi ','Rahul','Isha','Aman','Neha','Ved','Diya','Zoya'].map(name=>[name,name.trim().toLowerCase()+'@example.com'])],'Sample customers'),
  sales:table([
    ['Date','Region','Channel','Units','Revenue','Profit'],
    ...Array.from({length:96},(_,i)=>{
      const units=5+(i*17+i*i*3)%31
      const revenue=i===54?16900:units*(105+i%7*11)+Math.floor(i/8)*90
      return ['2026-'+String(1+Math.floor(i/8)).padStart(2,'0')+'-'+String(2+i%8*3).padStart(2,'0'),
        ['North','South','East','West'][i%4],['Online','Store','Partner'][i%3],
        units,revenue,i===31?'':Math.round(revenue*(.1+i%6*.04))-120]
    })
  ],'Sample sales'),
  orders: table([
    ['Order','Name','Amount','City','Status'],
    ['A01','Aditi',7200,'Delhi','Paid'],
    ['A02','Rahul',3400,'Mumbai','Pending'],
    ['A03','Isha',5800,'Delhi','Paid'],
    ['A04','Aman',2600,'Pune','Paid'],
    ['A05','Neha',4500,'Delhi','Pending'],
    ['A06','Ved',9100,'Pune','Paid'],
    ['A07','Diya',3500,'Mumbai','Paid'],
    ['A08','Rohan',6500,'Kolkata','Pending'],
  ],'Sample orders'),
  leads:table(example,'Sample leads'),
}

samples.previous={name:'Previous orders',fields:samples.orders.fields,rows:[
  ...samples.orders.rows.slice(0,7).map((r,i)=>i===1?{...r,Amount:'2900'}:r),
  {...samples.orders.rows[7],Order:'A09',Amount:'4100'}
]}

export function statistics(rows,column) {
  const values = rows.map(row=>number(row[column])).filter(Number.isFinite)
  const sum = values.reduce((acc,v)=>acc+v,0)
  const rounded = n=>Number(n.toPrecision(15))
  if (!Number.isFinite(sum)) throw Error('Numbers are too large to summarize.')
  return {
    Sum:rounded(sum), Count:rows.length,
    Average:values.length ? rounded(sum/values.length) : null,
    Maximum:values.length ? Math.max(...values) : null,
    Minimum:values.length ? Math.min(...values) : null,
    valid:values.length,
  }
}

export function resolveColumn(fields,rows,choice) {
  if (choice !== 'Auto') return choice
  return fields.find(f=>rows.some(r=>Number.isFinite(number(r[f])))) || fields[0]
}

export function ruleText(rule) {
  return [rule.field, rule.op, unary(rule.op)?'':rule.value].join(' ').trim()
}

// Walk the graph in dependency order. Each output port carries a list of rows.
// Only the graph and settings are persisted. File contents live in memory.
export function pipeline(flow, files = new Map()) {
  const steps = new Map(), edges = new Map(), history = new WeakMap()
  const log = [], ids=new WeakMap()
  function note(row,text) {
    if (!history.has(row)) history.set(row,[])
    history.get(row).push(text)
  }
  for (const node of getLayers(flow).flat()) {
    const c = node.config
    const incoming = flow.edges.filter(e=>e.target===node.id)
    const parents = incoming.map(e=>steps.get(e.source))
    const input = [...new Set(incoming.flatMap(e=>edges.get(e.id) || []))]
    const fields = [...new Set(parents.flatMap(s=>s.outFields))]
    const step = {node,input,fields,rows:input,outFields:fields,summary:catalog[node.kind].summary(c)}
    steps.set(node.id,step)
    try {
      if (isTrigger(node.kind)) {
        const data = node.kind === 'input' ?
          files.get(c.source) || (Object.hasOwn(samples,c.source) && samples[c.source]) :
          {fields:['Score'],rows:[{Score:String(c.score)}]}
        if (!data) throw Error('Reconnect your file')
        step.fields = step.outFields = data.fields
        step.input = step.rows = data.rows.map((r,i)=>{
          const row={...r}
          ids.set(row,node.id+'#'+i)
          return row
        })
        if (node.kind==='input') step.summary=data.name
        step.rows.forEach((row,i)=>{note(row,c.label+' · record '+(i+1));history.set(data.rows[i],history.get(row))})
      } else if (!incoming.length) throw Error('Connect an input')
      else if (parents.some(s=>s.error)) throw Error('Check previous step')

      if(tools.includes(node.kind)){
        step.sources=incoming.map((e,i)=>({name:parents[i].node.config.label,fields:parents[i].outFields,rows:edges.get(e.id)||[]}))
        const result=prepare(step,step.sources)
        step.prep=result
        step.summary=result.summary
        step.outFields=result.fields
        step.rows=result.rows.map(({row,parents})=>{
          if(row!==parents[0]){
            ids.set(row,node.id+'('+parents.map(r=>ids.get(r)).join(',')+')')
            history.set(row,parents.flatMap(r=>history.get(r)||[]))
          }
          note(row,c.label+' · '+result.summary)
          return row
        })
        result.issues.forEach(i=>note(i.row,c.label+' · '+i.reason))
      } else if (node.kind==='condition') {
        const group = c.group || defaultGroup(fields,node)
        const missing = group.rules.find(r=>!fields.includes(r.field))
        if (missing) throw Error('Missing column · '+missing.field)
        const split = splitRows(input,group)
        step.group=group
        step.split=split
        step.summary=group.rules.map(ruleText).join(' '+group.mode+' ')
        for (const [key,rows] of Object.entries(split)) {
          for (const row of rows) {
            const reasons=group.rules.map(r=>{
              const pass=evaluate(row,r)
              const actual=Object.hasOwn(row,r.field) ? row[r.field] : null
              return ruleText(r)+' (actual '+(actual ?? 'missing')+', '+(pass===null?'unknown':pass?'pass':'fail')+')'
            })
            note(row,c.label+' · '+({matched:'True',other:'False',review:'Review'})[key]+' · '+reasons.join(' '+group.mode+' '))
          }
        }
      } else if (node.kind==='formula') {
        const key=resolveColumn(fields,input,c.column)
        if(!fields.includes(key))throw Error('Select a numeric column')
        if(fields.includes(c.result))throw Error('Use a new result name')
        step.outFields=[...fields,c.result]
        step.rows=input.map(row=>{
          const x=number(row[key]),v=c.factor
          const value=Number.isFinite(x)?{Percent:x*v/100,Add:x+v,Subtract:x-v,Multiply:x*v}[c.operation]:''
          const next={...row,[c.result]:value}
          ids.set(next,ids.get(row))
          note(row,c.label+' · '+c.result+' = '+value)
          history.set(next,[...history.get(row)])
          return next
        })
      } else if (node.kind==='calculate') {
        const column=resolveColumn(fields,input,c.column)
        if (c.operation!=='Count' && !fields.includes(column)) throw Error('Missing column · '+column)
        const {valid,...stats}=statistics(input,column)
        step.stats=stats
        step.valid=valid
        step.column=column
        const output=c.operation==='All five'?stats:{[c.operation]:stats[c.operation]}
        if (input.length && !valid && c.operation!=='Count') throw Error('No numeric values')
        ids.set(output,node.id+'#summary')
        step.rows=[output]
        step.outFields=Object.keys(output)
        step.summary=c.operation==='All five'?'5 metrics · '+column:
          c.operation+' · '+(output[c.operation]?.toLocaleString('en-IN',{maximumFractionDigits:6}) ?? '—')
        input.forEach(row=>note(row,c.label+' · '+(c.operation==='Count'||Number.isFinite(number(row[column]))?'included':'ignored nonnumeric cell')))
        note(output,c.label+' · '+step.summary+' from '+input.length+' rows')
      } else if (node.kind==='transform') {
        const score=fields.find(f=>f.toLowerCase()==='score')
        if (!score) throw Error('Requires Score column')
        step.rows=input.map(row=>{
          const v=number(row[score])
          if (!Number.isFinite(v)) return row
          const next={...row,[score]:String(Math.max(0,Math.min(100,v+c.amount)))}
          note(row,c.label+' · '+v+' → '+next[score])
          ids.set(next,ids.get(row))
          history.set(next,[...history.get(row)])
          return next
        })
      } else if (!isTrigger(node.kind)) {
        if (node.kind==='export' && c.columns?.some(f=>!fields.includes(f))) throw Error('Check export columns')
        input.forEach(row=>note(row,c.label+' · '+step.summary))
      }

      for (const edge of flow.edges.filter(e=>e.source===node.id)) {
        const rows = step.split ? (edge.sourceHandle==='true'?step.split.matched:step.split.other) : step.rows
        edges.set(edge.id,rows)
      }
      const detail = step.split ? step.split.matched.length+' true · '+step.split.other.length+' false · '+step.split.review.length+' review' : step.summary
      log.push({id:node.id,kind:node.kind,name:c.label,message:step.input.length+' in · '+detail,
        incoming:incoming.filter(e=>edges.get(e.id)?.length).map(e=>e.id)})
    } catch(error) {
      step.error=error.message
      step.summary=error.message
    }
  }
  return {steps,edges,history,log,ids}
}

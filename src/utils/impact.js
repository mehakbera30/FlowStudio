import {number} from './records.js'
export const format=n=>n.toLocaleString('en-IN',{maximumFractionDigits:2})
export const delta=n=>(n>0?'+':'')+format(n)
export function interpret(input,fields){
  let text=input.trim()
  const rules=[]
  const named=name=>fields.find(f=>f.toLowerCase()===name.toLowerCase())
  const add=(name,op,value)=>{
    const field=named(name)
    if(!field)throw Error('No column named '+name)
    rules.push({field,op,value})
  }
  const status=text.match(/^(paid|unpaid|pending|cancelled)\s+orders?\s*/i)
  if(status){add('Status','=',status[1]);text=text.slice(status[0].length)}
  const from=text.match(/(?:^|\s+)from\s+(.+)$/i)
  if(from){add('City','=',from[1]);text=text.slice(0,from.index)}
  for(const clause of text.split(/\s+and\s+/i).filter(Boolean)){
    const m=clause.trim().match(/^(?:(.+?)\s+)?(at least|at most|above|below|over|under|equals|is|contains|>=|<=|>|<|=)\s+(.+)$/i)
    if(!m) throw Error('Try “Amount above 5000” or “Status is Paid and City is Delhi”.')
    add(m[1]||'Amount',({'at least':'≥','at most':'≤',above:'>',over:'>',below:'<',under:'<',equals:'=',is:'=',contains:'contains','>=':'≥','<=':'≤'})[m[2].toLowerCase()]||m[2],m[3])
  }
  if(!rules.length)throw Error('Enter a rule first.')
  return {rules,mode:'AND'}
}
function routes(report,step){
  const map=new Map()
  for(const [key,bucket] of Object.entries(step.split)){
    for(const row of bucket)map.set(report.ids.get(row),{row,route:{matched:'True',other:'False',review:'Review'}[key]})
  }
  return map
}
export function impact(before,after,id,field,rate){
  const old=before.steps.get(id),next=after.steps.get(id)
  if(!old?.split||!next?.split)return null
  const A=routes(before,old),B=routes(after,next)
  const changed=[]
  for(const [key,a] of A){
    const b=B.get(key)
    if(!b||a.route===b.route)continue
    changed.push({key,row:b.row,from:a.route,to:b.route,
      kind:b.route==='True'?'Added':a.route==='True'?'Removed':'Review',
      before:before.history.get(a.row)||[],after:after.history.get(b.row)||[]})
  }
  const metrics=[]
  function metric(name,a,b){metrics.push({name,a,b,diff:b-a})}
  metric('Eligible rows',old.split.matched.length,next.split.matched.length)
  metric('Review',old.split.review.length,next.split.review.length)
  let skipped=[0,0]
  if(field){
    const totals=[old,next].map((step,i)=>step.split.matched.reduce((sum,row)=>{
      const v=number(row[field])
      if(!Number.isFinite(v)){skipped[i]++;return sum}
      return sum+v
    },0))
    metric(field,...totals)
    metric('Cost at '+rate+'%',...totals.map(n=>Math.round(n*rate)/100))
  }
  for(const [key,s] of after.steps){
    const previous=before.steps.get(key)
    if(!previous||key===id)continue
    if(s.input.length!==previous.input.length)metric(s.node.config.label+' · rows',previous.input.length,s.input.length)
    if(s.node.kind==='calculate'&&previous.stats&&s.stats){
      for(const f of s.outFields){
        if(Number.isFinite(previous.stats[f])&&Number.isFinite(s.stats[f])&&previous.stats[f]!==s.stats[f])
          metric(s.node.config.label+' · '+f,previous.stats[f],s.stats[f])
      }
    }
  }
  return {metrics,changed,skipped,old:old.summary,next:next.summary}
}
export function reportText(data){
  return ['FlowStudio · Impact Preview',new Date().toISOString(),'Saved rule  '+data.old,'Draft rule  '+data.next,'',
    ...data.metrics.map(m=>m.name+'   '+format(m.a)+' → '+format(m.b)+'   ('+delta(m.diff)+')'),
    'Nonnumeric cells skipped  '+data.skipped.join(' → '),'','Changed paths · '+data.changed.length,
    ...data.changed.slice(0,30).map(c=>c.key+'   '+c.from+' → '+c.to+'   '+c.after.join(' / ')),
    data.changed.length>30?'First 30 affected records shown.':''].join('\n')
}

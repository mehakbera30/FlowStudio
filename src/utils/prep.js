import {number} from './records.js'
const text=v=>String(v??'').trim()
const read=(r,f)=>Object.hasOwn(r,f)?r[f]:''
export const tools=['clean','join','compare','check']

function iso(value,style){
  const parts=text(value).match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
  if(!parts)return value
  let [,d,m,y]=parts
  if(style==='MM/DD/YYYY')[d,m]=[m,d]
  const result=[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')
  return Number.isFinite(Date.parse(result))&&new Date(result).toISOString().startsWith(result)?result:value
}
function column(fields,key){
  const field=key==='Auto'?fields[0]:key
  if(!fields.includes(field))throw Error('Missing column · '+field)
  return field
}
export function prepare(step,sources) {
  const {fields,input,node}=step,c=node.config
  const changes=[],issues=[]
  const key=column(sources[c.order==='Reverse'&&sources.length===2?1:0].fields,c.key)
  function issue(row,reason,index){issues.push({row,reason,index})}
  if(node.kind==='clean'){
    const seen=new Set(),rows=[]
    const selected=c.target==='All'?fields:[column(fields,c.target)]
    input.forEach((row,i)=>{
      const next={...row}
      for(const f of selected){
        const old=read(row,f)
        let value=c.trim==='Yes'?text(old):old
        if(c.date!=='Off')value=iso(value,c.date)
        if(!text(value)&&c.fill!=='Keep blank')value=c.fill
        if(old!==value)changes.push({row:i+1,field:f,before:old,after:value})
        next[f]=value
      }
      const id=c.dedupe==='Entire row'?JSON.stringify(fields.map(f=>next[f])):text(next[key])
      if(c.dedupe!=='Off'&&id&&seen.has(id))issue(row,'Duplicate removed',i)
      else {seen.add(id);rows.push({row:next,parents:[row]})}
    })
    return {rows,fields,changes,issues,summary:changes.length+' edits · '+issues.length+' removed'}
  }
  if(node.kind==='check'){
    const counts=new Map()
    for(const row of input){const k=text(read(row,key));counts.set(k,(counts.get(k)||0)+1)}
    input.forEach((row,i)=>{
      const v=text(read(row,key))
      if(!v)issue(row,key+' is empty',i)
      else if(c.rule==='Unique'&&counts.get(v)>1)issue(row,key+' is repeated',i)
      else if(c.rule==='Numeric'&&!Number.isFinite(number(v)))issue(row,key+' is not numeric',i)
    })
    return {rows:input.map(row=>({row,parents:[row]})),fields,issues,summary:issues.length+' flagged · '+key}
  }
  if(sources.length!==2)throw Error('Connect two sources in order')
  let [left,right]=sources
  if(c.order==='Reverse')[left,right]=[right,left]
  const a=column(left.fields,c.key),b=column(right.fields,c.right)
  function index(source,field,side){
    const map=new Map()
    source.rows.forEach((row,i)=>{
      const k=text(row[field])
      if(!k)issue(row,side+' · empty key',i)
      else if(map.has(k))throw Error(side+' · duplicate key '+k+'. Clean duplicates first.')
      else map.set(k,row)
    })
    return map
  }
  const L=index(left,a,'First'),R=index(right,b,'Second')
  const rows=[]
  if(node.kind==='join'){
    const output=[...left.fields]
    const names=right.fields.map(f=>{
      let name=f
      while(output.includes(name))name='Right.'+name
      output.push(name)
      return name
    })
    for(const [k,row] of L){
      const other=R.get(k)
      if(!other)issue(row,'First only · '+k)
      if(other||c.mode==='Left')rows.push({row:{...row,...Object.fromEntries(right.fields.map((f,i)=>[names[i],other?.[f]??'']))},parents:other?[row,other]:[row]})
    }
    if(c.mode==='Left')for(const row of left.rows)if(!text(row[a]))rows.push({row:{...row,...Object.fromEntries(names.map(n=>[n,'']))},parents:[row]})
    for(const [k,row] of R)if(!L.has(k))issue(row,'Second only · '+k)
    return {rows,fields:output,issues,summary:rows.length+' output · '+issues.length+' unmatched'}
  }
  const cols=fields.filter(f=>f!==a&&f!==b)
  const output=['Change','Key','Changed fields',...cols.flatMap(f=>['Before '+f,'After '+f])]
  for(const k of new Set([...L.keys(),...R.keys()])){
    const before=L.get(k),after=R.get(k)
    const changed=cols.filter(f=>read(before||{},f)!==read(after||{},f))
    const Change=!before?'Added':!after?'Removed':changed.length?'Changed':'Same'
    if(Change==='Same')continue
    rows.push({row:{Change,Key:k,'Changed fields':changed.join(', '),...Object.fromEntries(cols.flatMap(f=>[
      ['Before '+f,read(before||{},f)],['After '+f,read(after||{},f)]]))},parents:[before,after].filter(Boolean)})
  }
  const amount=c.total==='Auto'?cols.find(f=>[...L.values(),...R.values()].some(r=>Number.isFinite(number(r[f])))):column(fields,c.total)
  const sum=m=>[...m.values()].reduce((s,row)=>s+(number(row[amount])||0),0)
  const totals=amount?{amount,before:sum(L),after:sum(R)}:null
  return {rows,fields:output,issues,totals,summary:rows.length+' differences'}
}

import {number} from './records.js'

export const charts = ['Bar','Pie','Donut','Line','Area','Histogram']
export const metrics = ['Sum','Count','Average','Median','Minimum','Maximum','Distinct']
export const fmt = value => Number.isFinite(value) ? value.toLocaleString('en-IN',{maximumFractionDigits:3}) : '—'
const mean = values => values.reduce((a,b)=>a+b,0)/values.length
const empty = value => value == null || String(value).trim()===''
const numbers = (rows,key) => rows.map(r=>number(r[key])).filter(Number.isFinite)

// Linear interpolation between neighbouring order statistics.
export function quantile(sorted,p) {
  if (!sorted.length) return null
  const index=(sorted.length-1)*p, low=Math.floor(index)
  return sorted[low]+(sorted[Math.ceil(index)]-sorted[low])*(index-low)
}

export function describe(rows,key) {
  const values=numbers(rows,key).sort((a,b)=>a-b)
  const n=values.length, avg=n?mean(values):null
  const q1=quantile(values,.25), q3=quantile(values,.75), fence=1.5*(q3-q1)
  const outliers=rows.filter(row=>{
    const v=number(row[key])
    return Number.isFinite(v) && (v<q1-fence || v>q3+fence)
  })
  return {n,avg,q1,q3,outliers,min:values[0],max:values.at(-1),median:quantile(values,.5),
    p90:quantile(values,.9),sum:n?values.reduce((a,b)=>a+b,0):null,
    sd:n>1?Math.sqrt(values.reduce((s,v)=>s+(v-avg)**2,0)/(n-1)):null}
}

export function measure(rows,key,metric) {
  if(metric==='Count') return rows.length
  if(metric==='Distinct') return new Set(rows.map(r=>r[key]).filter(v=>!empty(v))).size
  const values=numbers(rows,key)
  if(!values.length) return null
  switch(metric) {
    case 'Sum': return values.reduce((a,b)=>a+b,0)
    case 'Average': return mean(values)
    case 'Median': return quantile(values.sort((a,b)=>a-b),.5)
    case 'Minimum': return Math.min(...values)
    case 'Maximum': return Math.max(...values)
  }
}

export function groupRows(rows,key,period='Exact') {
  const groups=new Map()
  for(const row of rows) {
    let label=empty(row[key])?'(Blank)':String(row[key])
    if(period!=='Exact') {
      const date=label.slice(0,10)
      const parsed=Date.parse(date)
      label=/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(parsed) &&
        new Date(parsed).toISOString().slice(0,10)===date ?
        date.slice(0,{Day:10,Month:7,Year:4}[period]):'(Invalid date)'
    }
    if(!groups.has(label)) groups.set(label,[])
    groups.get(label).push(row)
  }
  return [...groups].map(([label,records])=>({label,records}))
}

export function histogram(rows,key,bins=8) {
  const valid=rows.filter(r=>Number.isFinite(number(r[key])))
  if(!valid.length) return []
  const values=numbers(valid,key), lo=Math.min(...values), hi=Math.max(...values)
  if(lo===hi) return [{label:fmt(lo),records:valid,value:valid.length}]
  const width=(hi-lo)/bins
  const result=Array.from({length:bins},(_,i)=>({
    label:fmt(lo+i*width)+' – '+fmt(lo+(i+1)*width),value:0,records:[]
  }))
  valid.forEach((r,i)=>{
    const bin=result[Math.min(bins-1,Math.floor((values[i]-lo)/width))]
    bin.records.push(r)
    bin.value++
  })
  return result
}

// Pairwise complete observations only. Constant columns have no correlation.
export function regression(rows,x,y) {
  const points=rows.map(row=>({x:number(row[x]),y:number(row[y]),row}))
    .filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))
  const n=points.length
  const mx=mean(points.map(p=>p.x)), my=mean(points.map(p=>p.y))
  let xx=0, xy=0, yy=0
  for(const p of points) {
    xx+=(p.x-mx)**2
    xy+=(p.x-mx)*(p.y-my)
    yy+=(p.y-my)**2
  }
  const r=xx&&yy?Math.min(1,Math.max(-1,xy/Math.sqrt(xx*yy))):null
  const slope=xx?xy/xx:null
  return {points,n,r,slope,intercept:xx?my-slope*mx:null,r2:r===null?null:r*r}
}

export function pivot(rows,by,across,key,metric,period) {
  const cols=groupRows(rows,across)
  const grid=groupRows(rows,by,period).map(({label,records})=>{
    const cells=new Map(groupRows(records,across).map(c=>[c.label,c.records]))
    return {label,records,cells,total:measure(records,key,metric)}
  })
  return {cols,grid}
}

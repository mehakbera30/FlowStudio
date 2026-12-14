import {useState} from 'react'
import {ArrowRight,Download,GitCompare} from 'lucide-react'
import {impact,format,delta,interpret,reportText} from '../utils/impact'
import {number} from '../utils/records'
import './impact.css'

export function RulePrompt({fields,set}){
  const [phrase,type]=useState('')
  const [error,warn]=useState('')
  return <details className="prompt"><summary>Describe a rule in English</summary>
    <label className="field">Match all conditions<input value={phrase} placeholder="Paid orders above 5000 from Delhi" onChange={e=>type(e.target.value)}/></label>
    <button className="button" onClick={()=>{try{set({group:interpret(phrase,fields)});warn('')}catch(e){warn(e.message)}}}>Fill draft rules</button>
    <p>{error||'Try “Amount at least 3000 and City is Delhi”. Review the generated rules below.'}</p>
  </details>
}
export function Impact({step,before,after,set,saveReport}){
  const [feedback,message]=useState('')
  const {fields,input,node}=step,c=node.config
  const field=(fields.includes(c.amountField)?c.amountField:null)||fields.find(f=>f.toLowerCase()==='amount')||fields.find(f=>input.some(row=>Number.isFinite(number(row[f]))))
  const rate=c.rate??10
  const [selected,select]=useState(null)
  const [filter,find]=useState('')
  const [limit,more]=useState(10)
  const data=impact(before,after,node.id,field,rate)
  const visible=data?.changed.filter(r=>Object.values(r.row).join(' ').toLowerCase().includes(filter.trim().toLowerCase()))||[]
  const entry=visible.find(c=>c.key===selected)
  function download(){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([reportText(data)],{type:'text/plain;charset=utf-8'}))
    link.download='impact-preview.txt'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  return <section className="impact">
    <div className="data-line"><b><GitCompare size={18}/>Impact Preview</b>
      <button disabled={!data} className="button" onClick={download}><Download size={15}/>Report</button></div>
    {saveReport&&<><button className="button" disabled={!data} onClick={async()=>{
      try{await saveReport(data);message('Saved to Cloud workspace → Reports')}catch(e){message(e.message)}
    }}>Save summary</button><p role="status">{feedback||'Saves rule values and totals only.'}</p></>}
    <div className="math-fields">
      <label className="field">Total column<select value={field||''} onChange={e=>set({amountField:e.target.value,rate})}>
        {!field&&<option value="">Choose column</option>}
        {fields.map(f=><option key={f}>{f}</option>)}</select></label>
      <label className="field">Estimate cost (%)<input type="number" min="0" max="100" step=".1" value={rate} disabled={!field} onChange={e=>set({amountField:field,rate:Math.min(100,Math.max(0,+e.target.value))})}/></label>
    </div>
    {!data?<p>Complete the rule and connect valid data to compare both versions.</p>:<>
      <div className="rule-pair"><span>Saved<b>{data.old}</b></span><ArrowRight size={16}/><span>Draft<b>{data.next}</b></span></div>
      <div className="grid-scroll"><table><thead><tr><th>Metric</th><th>Saved</th><th>Draft</th><th>Change</th></tr></thead>
      <tbody>{data.metrics.map((m,i)=><tr key={i}><td>{m.name}</td><td>{format(m.a)}</td><td>{format(m.b)}</td><td className={m.diff>0?'plus':m.diff<0?'minus':''}>{delta(m.diff)}</td></tr>)}</tbody></table></div>
      {field&&<p>Both estimates use {rate}% of eligible {field}. Skipped nonnumeric cells · {data.skipped.join(' → ')}</p>}
      <b>{data.changed.length} affected · {data.changed.filter(r=>r.kind==='Added').length} added · {data.changed.filter(r=>r.kind==='Removed').length} removed</b>
      {!data.changed.length?<p>Change a threshold above to test a different outcome.</p>:<>
        <input className="record-search" aria-label="Find affected records" placeholder="Search affected rows…" value={filter} onChange={e=>{find(e.target.value);select(null)}}/>
        {entry&&<div className="path"><button className="trace" onClick={()=>select(null)}>Close explanation</button>
          {['before','after'].map(k=><div key={k}><b>{k==='before'?'Saved':'Draft'} · {entry.key}</b>{entry[k].map((line,i)=><p key={i}>{line}</p>)}</div>)}</div>}
        {visible.slice(0,limit).map(r=><button key={r.key} className="affected" onClick={()=>select(r.key)}>
          <span>{Object.values(r.row).slice(0,3).join(' · ')}</span><small>{r.from} → {r.to}</small><b>Why?</b></button>)}
        {visible.length>limit&&<button className="trace" onClick={()=>more(limit+30)}>Show more</button>}
      </>}
    </>}
  </section>
}

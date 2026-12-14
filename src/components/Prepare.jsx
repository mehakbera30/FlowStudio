import {catalog} from '../data/catalog'
import {Results} from './DataStudio'
import {format,delta} from '../utils/impact'
export default function Prepare({step,config,set,history}){
  const {node,sources=[],fields,prep}=step
  const pair=['compare','join'].includes(node.kind)
  const [left,right]=config.order==='Reverse'?[sources[1],sources[0]]:sources
  return <>
    {pair&&<p>Connect two sources in order. First · {left?.name||'missing'}. Second · {right?.name||'missing'}. Use unique keys. Blank keys are flagged.</p>}
    <div className="math-fields">{catalog[node.kind].fields.map(f=>{
      const choices=f.key==='right'?right?.fields:f.key==='key'&&pair?left?.fields:fields
      const options=f.options||[...new Set([f.value,...(choices||[])])]
      return <label className="field" key={f.key}>{f.label}
        {f.key==='fill'?<input value={config.fill} onChange={e=>set({fill:e.target.value})}/>:<select value={config[f.key]} onChange={e=>set({[f.key]:e.target.value})}>
          {!options.includes(config[f.key])&&<option value={config[f.key]}>Missing · {config[f.key]}</option>}
          {options.map(o=><option key={o}>{o}</option>)}</select>}</label>
    })}</div>
    {node.kind==='clean'&&<p>Key is used for duplicate checks. The first row is kept. Dates become YYYY-MM-DD. Invalid dates stay unchanged. Use “Keep blank” to leave empty cells alone.</p>}
    {prep&&<>
      <b>{step.summary}</b>
      {prep.totals&&<p>{prep.totals.amount} · {format(prep.totals.before)} → {format(prep.totals.after)} ({delta(prep.totals.after-prep.totals.before)}). Totals use numeric values with nonblank keys.</p>}
      {prep.changes?.length>0&&<div className="grid-scroll"><table><thead><tr><th>Row</th><th>Field</th><th>Before</th><th>After</th></tr></thead>
        <tbody>{prep.changes.slice(0,100).map((c,i)=><tr key={i}><td>{c.row}</td><td>{c.field}</td><td style={{whiteSpace:'pre'}}>{JSON.stringify(c.before)}</td><td>{c.after}</td></tr>)}</tbody></table></div>}
      {prep.changes?.length>100&&<p>First 100 edits shown.</p>}
      {prep.issues.length>0&&<div className="grid-scroll"><table><thead><tr><th>Issue</th><th>Source row</th></tr></thead><tbody>{prep.issues.slice(0,100).map((issue,i)=><tr key={i}><td>{issue.reason}</td><td>{issue.index==null?'—':issue.index+1}</td></tr>)}</tbody></table></div>}
      {prep.issues.length>0&&<Results label="Flagged" fields={fields} rows={prep.issues.map(i=>i.row)} history={history}/>}
      <Results label="Output" fields={step.outFields} rows={step.rows} history={history}/>
    </>}
  </>
}

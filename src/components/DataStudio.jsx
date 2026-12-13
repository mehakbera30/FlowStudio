import { useState } from 'react'
import { Download, Mail, Plus, X } from 'lucide-react'
import { IconButton } from './Icons'
import { csv, operators, personalize, unary } from '../utils/records'
import './data.css'

export function Rules({ fields, group, change }) {
  function update(index, patch) {
    change({...group,rules:group.rules.map((r,i) => i===index ? {...r,...patch} : r)})
  }
  return <section className="rules">
    <div className="data-line">
      <b>Match records</b>
      <select aria-label="Combine rules" value={group.mode} onChange={e=>change({...group,mode:e.target.value})}>
        <option value="AND">All rules (AND)</option><option value="OR">Any rule (OR)</option>
      </select>
    </div>
    {group.rules.map((r,i)=><div className="rule" key={i}>
      <select aria-label={'Column '+(i+1)} value={r.field} onChange={e=>update(i,{field:e.target.value})}>
        {!fields.includes(r.field) && <option value={r.field}>Missing · {r.field}</option>}
        {fields.map(f=><option key={f}>{f}</option>)}
      </select>
      <select aria-label={'Operator '+(i+1)} value={r.op} onChange={e=>update(i,{op:e.target.value})}>
        {operators.map(op=><option key={op}>{op}</option>)}
      </select>
      <input aria-label={'Value '+(i+1)} disabled={unary(r.op)} placeholder={unary(r.op)?'—':'Value'} value={unary(r.op)?'':r.value} onChange={e=>update(i,{value:e.target.value})}/>
      <IconButton label={'Remove rule '+(i+1)} disabled={group.rules.length===1}
        onClick={()=>change({...group,rules:group.rules.filter((_,j)=>j!==i)})}><X/></IconButton>
    </div>)}
    <button disabled={group.rules.length>=50} className="add-rule" onClick={()=>change({...group,rules:[...group.rules,{field:fields[0],op:'=',value:''}]})}><Plus size={16}/>Add rule</button>
  </section>
}

export function Results({ fields, rows, label, history, configured }) {
  const [record,choose] = useState(null)
  const [search,filter] = useState('')
  if (search) rows=rows.filter(row=>fields.some(k=>String(row[k]??'').toLowerCase().includes(search.toLowerCase())))
  const [page,setPage] = useState(0)
  const pages = Math.max(1,Math.ceil(rows.length/8))
  const index = Math.min(page,pages-1)
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['\ufeff',csv(fields,rows)],{type:'text/csv;charset=utf-8'}))
    link.download = 'flowstudio-'+label.replace(/[^a-z0-9]+/gi,'-')+'.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  return <>
    <div className="data-line">
      <b>{label} · {rows.length}</b>
      {!configured && <button disabled={!rows.length} className="button" onClick={download}><Download size={16}/>Download CSV</button>}
    </div>
    <input className="record-search" placeholder="Search records…" aria-label="Search records" value={search}
      onChange={e=>{filter(e.target.value);setPage(0);choose(null)}}/>
    {record && <div className="path"><div className="data-line"><b>Record path</b><IconButton label="Close explanation" onClick={()=>choose(null)}><X/></IconButton></div>
      {history.get(record)?.map((line,i)=><p key={i}>{line}</p>)}</div>}
    <div className="grid-scroll">
      <table><thead><tr><th>Trace</th>{fields.map(f=><th key={f}>{f}</th>)}</tr></thead>
        <tbody>{rows.slice(index*8,index*8+8).map((row,i)=><tr key={i}><td><button className="trace" onClick={()=>choose(row)}>Explain</button></td>
          {fields.map(f=><td key={f}>{String(row[f] ?? '') || '—'}</td>)}</tr>)}</tbody>
      </table>
      {!rows.length && <p>No records in this group.</p>}
    </div>
    {pages>1 && <div className="data-line">
      <button className="button" disabled={!index} onClick={()=>{choose(null);setPage(index-1)}}>Previous</button>
      {index+1} / {pages}
      <button className="button" disabled={index===pages-1} onClick={()=>{choose(null);setPage(index+1)}}>Next</button>
    </div>}
  </>
}

export function EmailPreview({node,rows,fields}) {
  const [index,setIndex] = useState(0)
  const row = rows[Math.min(index, rows.length-1)]
  const name = fields.find(f=>f.toLowerCase()==='name')
  const email = fields.find(f=>f.toLowerCase()==='email')
  const [body,setBody] = useState((name ? 'Hi {{'+name+'}},\n\n' : '') + node.config.message)
  if (!row) return <p>No records reached this email step.</p>
  return <section className="mail-preview">
    <div className="data-line"><b><Mail size={16}/> Email preview</b>
      <select aria-label="Preview record" value={rows.indexOf(row)} onChange={e=>setIndex(Number(e.target.value))}>
        {rows.map((r,i)=><option key={i} value={i}>{i+1} · {r[name] || r[fields[0]]}</option>)}
      </select>
    </div>
    <label className="field">Personalize with {'{{Column}}'} tags
      <textarea rows={3} value={body} onChange={e=>setBody(e.target.value)}/>
    </label>
    <article><b>To</b> {email ? row[email] || 'Missing address' : node.config.to}
      <h3>{personalize(node.config.subject,row)}</h3>{personalize(body,row)}</article>
    <p>Preview only. No email will be sent.</p>
  </section>
}

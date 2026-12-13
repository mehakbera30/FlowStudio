import { useMemo, useRef, useState } from 'react'
import { Braces, Download, FileSpreadsheet, Mail, Plus, Upload, X } from 'lucide-react'
import { Dialog } from './Dialogs'
import { IconButton, NodeIcon } from './Icons'
import { conditions, csv, defaultGroup, example, operators, parseData, personalize, processRows, readData, table, unary } from '../utils/records'
import './data.css'

function Rules({ fields, group, change }) {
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
        {fields.map(f=><option key={f}>{f}</option>)}
      </select>
      <select aria-label={'Operator '+(i+1)} value={r.op} onChange={e=>update(i,{op:e.target.value})}>
        {operators.map(op=><option key={op}>{op}</option>)}
      </select>
      <input aria-label={'Value '+(i+1)} disabled={unary(r.op)} placeholder={unary(r.op)?'—':'Value'} value={unary(r.op)?'':r.value} onChange={e=>update(i,{value:e.target.value})}/>
      <IconButton label={'Remove rule '+(i+1)} disabled={group.rules.length===1}
        onClick={()=>change({...group,rules:group.rules.filter((_,j)=>j!==i)})}><X/></IconButton>
    </div>)}
    <button className="add-rule" onClick={()=>change({...group,rules:[...group.rules,{field:fields[0],op:'=',value:''}]})}><Plus size={16}/>Add rule</button>
  </section>
}

function Results({ fields, rows, label }) {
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
      <button disabled={!rows.length} className="button" onClick={download}><Download size={16}/>Download CSV</button>
    </div>
    <div className="grid-scroll">
      <table><thead><tr>{fields.map(f=><th key={f}>{f}</th>)}</tr></thead>
        <tbody>{rows.slice(index*8,index*8+8).map((row,i)=><tr key={i}>
          {fields.map(f=><td key={f}>{row[f] || '—'}</td>)}</tr>)}</tbody>
      </table>
      {!rows.length && <p>No records in this group.</p>}
    </div>
    {pages>1 && <div className="data-line">
      <button className="button" disabled={!index} onClick={()=>setPage(index-1)}>Previous</button>
      {index+1} / {pages}
      <button className="button" disabled={index===pages-1} onClick={()=>setPage(index+1)}>Next</button>
    </div>}
  </>
}

function EmailPreview({node,rows,fields}) {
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

export default function DataStudio({flow,close,visible}) {
  const [data,setData] = useState(()=>table(example,'Sample leads'))
  const [custom,setCustom] = useState({})
  const [active,setActive] = useState('')
  const [tab,setTab] = useState('matched')
  const [output,setOutput] = useState('')
  const [paste,setPaste] = useState(false)
  const [json,setJson] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const file = useRef(null)
  const nodes = useMemo(()=>conditions(flow),[flow])
  const selected = nodes.find(n=>n.id===active) || nodes[0]
  const groups = useMemo(()=>Object.fromEntries(nodes.map(n=>[n.id,custom[n.id] || defaultGroup(data.fields,n)])),[nodes,custom,data])
  const result = useMemo(()=>{
    try { return processRows(flow,data,groups) }
    catch(e) { return {error:e.message} }
  },[flow,data,groups])
  const split = result.splits?.get(selected?.id)
  const step = result.counts?.find(s=>s.node.id===output)
  const labels = {matched:'Matched',other:'Unmatched',review:'Review'}
  const rows = step?.rows || split?.[tab] || []
  function load(next) {
    setData(next); setError(''); setPaste(false); setCustom({}); setTab('matched')
    setOutput(''); setJson(''); setActive('')
  }
  async function upload(e) {
    const chosen = e.target.files[0]
    if (!chosen) return
    e.target.value=''
    setBusy(true)
    try { load(await readData(chosen)) }
    catch(err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return <Dialog visible={visible} title="Filter data" className="data-studio" close={close}>
    {!!nodes.length ? <>
      <div className="data-line source">
        <b><FileSpreadsheet size={19}/>{data.name} · {data.rows.length} rows</b>
        <input type="file" ref={file} accept=".csv,.xlsx,.json" hidden onChange={upload}/>
        <button className="button" disabled={busy} onClick={()=>file.current.click()}><Upload size={16}/>{busy?'Reading…':'Upload file'}</button>
        <button className="button" disabled={busy} onClick={()=>{setPaste(!paste);setError('')}}><Braces size={16}/>Paste JSON</button>
        <button className="button" disabled={busy} onClick={()=>load(table(example,'Sample leads'))}>Reset sample</button>
      </div>
      <p>CSV, Excel (.xlsx, first sheet) or JSON. Data and rules stay in this tab until you reload or switch workflows.</p>
      {paste && <div className="paste-box">
        <label className="field">JSON records<textarea rows={4} value={json} maxLength={5242880} onChange={e=>setJson(e.target.value)}
          placeholder='[{"Name":"Asha","Score":82},{"Name":"Ira","Score":56}]'/></label>
        <button className="button primary" disabled={busy} onClick={()=>{
          try { load(parseData(json,'Pasted JSON',true)) } catch(e) { setError(e.message) }
        }}>Load records</button>
      </div>}
      {error && <p role="alert" className="danger">{error} Previous data kept.</p>}
      <div className="data-line condition-name">
        <NodeIcon kind="condition"/>
        {nodes.length>1 ? <select aria-label="Condition node" value={selected.id} onChange={e=>{setActive(e.target.value);setOutput('');setTab('matched')}}>
          {nodes.map((n,i)=><option key={n.id} value={n.id}>{i+1} · {n.config.label}</option>)}
        </select> : <b>{selected.config.label}</b>}
        <span>Live results</span>
      </div>
      <Rules fields={data.fields} group={groups[selected.id]} change={group=>{
        setCustom({...custom,[selected.id]:group}); setOutput('');setTab('matched')
      }}/>
      {result.error ? <p role="alert" className="danger">{result.error}</p> : <>
        <div className="buckets">{Object.entries(labels).map(([key,label])=>
          <button key={key} className={key} aria-pressed={!step && key===tab} onClick={()=>{setTab(key);setOutput('')}}>
            {label}<strong>{split[key].length}</strong></button>)}</div>
        {tab==='review' && !step && <p>These rows have missing or invalid values. Neither branch receives them.</p>}
        <p>Matched rows follow True. Unmatched rows follow False. Select a step to inspect its input.</p>
        <div className="steps">{result.counts.map(({node,rows})=>
          <button key={node.id} aria-pressed={output===node.id} onClick={()=>setOutput(node.id)}>
            <NodeIcon kind={node.kind} size={15}/>{node.config.label} · {rows.length}</button>)}</div>
        {step?.node.kind==='email' && <EmailPreview key={step.node.id} {...step} fields={data.fields}/>}
        <Results key={output+tab+selected.id} rows={rows} fields={data.fields} label={step?.node.config.label || labels[tab]}/>
      </>}
    </> : <p>Connect a Webhook or Schedule to a Condition on your canvas, or open the Lead Qualification template to try filtering.</p>}
  </Dialog>
}

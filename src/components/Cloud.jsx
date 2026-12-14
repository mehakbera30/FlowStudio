import {useState,useEffect} from 'react'
import {Cloud as CloudIcon,FileText,History,Trash2,ArrowRight} from 'lucide-react'
import {Dialog} from './Dialogs'
import {IconButton} from './Icons'
import {snapshot} from '../utils/cloud'
import {format,delta} from '../utils/impact'
import {parseWorkflow} from '../utils/workflow'
import './cloud.css'

export function Cloud({session,flow,files,load,close,saved}){
  const [notice,notify]=useState('')
  const [list,show]=useState([]),[kind,tab]=useState('workflow')
  const [include,toggle]=useState(false),[busy,wait]=useState(false)
  const [error,warn]=useState(''),[detail,view]=useState(null)
  const available=flow.nodes.some(n=>n.kind==='input'&&files.has(n.config.source))
  const visible=list.filter(i=>i.kind===kind)
  async function refresh(){show((await session.items()).items)}
  async function task(fn){
    wait(true);warn('');notify('')
    try{await fn()}catch(e){warn(e.message)}finally{wait(false)}
  }
  useEffect(()=>{task(refresh)},[])
  async function open(item){
    const data=await session.items('GET',item.id)
    if(data.kind==='workflow'){
      if(!window.confirm('Open '+item.name+'? Unsaved edits in the current canvas will be lost.'))return
      load(parseWorkflow(JSON.stringify(data.flow)),data.files,item.id)
    }else view({...item,...data})
  }
  async function remove(item){
    if(!window.confirm('Delete this saved copy and any files stored with it?'))return
    await session.items('DELETE',item.id)
    view(null)
    await refresh()
  }
  return <Dialog title="Cloud workspace" className="cloud-dialog" close={close}>
    <button className="button" onClick={close}>Continue to canvas</button>
    <p>{session.email} · {session.mode==='private'?'Private site':'MongoDB'} · latest 1,000 entries</p>
    <div className="cloud-tabs">{[['workflow','Workflows',CloudIcon],['run','Runs',History],['report','Reports',FileText]].map(([key,name,Icon])=>
      <button key={key} aria-pressed={key===kind} onClick={()=>{tab(key);view(null)}}><Icon size={16}/>{name}</button>)}</div>
    {kind==='workflow'&&<section className="save-box">
      <b>{flow.name}</b>
      <p>Save a new copy with the current layout, settings and rule values. Earlier copies stay available.</p>
      {available&&<label><input type="checkbox" checked={include} onChange={e=>toggle(e.target.checked)}/> Include uploaded rows and filenames in this copy</label>}
      <p>{include?'Anyone with access to this account can open the included records. Delete this copy to remove them.':'Uploaded records stay on this device. Reattach files when opening a settings-only copy.'} Limit 1.5 MB.</p>
      <button className="button primary" disabled={busy} onClick={()=>task(async()=>{
        await session.items('POST','',snapshot(flow,files,include))
        saved(flow)
        notify('Cloud copy saved.')
        toggle(false)
        await refresh()
      })}>Save cloud copy</button>
    </section>}
    {kind==='run'&&<p>Completed previews record step names and incoming counts. No individual rows are logged.</p>}
    {kind==='report'&&<p>Use Save summary in Impact Preview to keep rules and aggregate changes.</p>}
    {notice&&<p role="status">{notice}</p>}
    {error&&<p role="alert" className="danger">{error}</p>}
    {detail&&<section className="save-box"><b>{detail.name}</b>
      {kind==='report'&&<><p>{detail.old} → {detail.next} · {detail.affected} affected</p>
        {detail.metrics.map((m,i)=><p key={i}>{m.name} · {format(m.a)} → {format(m.b)} ({delta(m.b-m.a)})</p>)}</>}
      {detail.steps?.map((s,i)=><p key={i}>{s.label} · {s.rows} rows</p>)}
      <button className="trace" onClick={()=>view(null)}>Close details</button></section>}
    {busy&&<p role="status">Syncing…</p>}
    {!busy&&!visible.length&&<p>No saved entries yet.</p>}
    {visible.map(item=><div key={item.id} className="cloud-row">
      <button disabled={busy} onClick={()=>task(()=>open(item))}><span><b>{item.name}</b>
        <small>{new Date(item.created).toLocaleString()}{item.kind==='workflow'?(item.uploads?' · Includes '+item.uploads+' file(s)':' · Settings only'):''}</small></span><ArrowRight size={16}/></button>
      <IconButton disabled={busy} label={'Delete '+item.name} onClick={()=>task(()=>remove(item))}><Trash2 size={16}/></IconButton></div>)}
  </Dialog>
}

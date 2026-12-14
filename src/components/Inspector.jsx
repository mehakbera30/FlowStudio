import {Impact,RulePrompt} from './Impact'
import Prepare from './Prepare'
import {tools} from '../utils/prep'
import Analytics from './Analytics'
import {useRef,useState} from 'react'
import {Download, Upload, Copy, Trash2} from 'lucide-react'
import {Dialog} from './Dialogs'
import {Rules,Results,EmailPreview} from './DataStudio'
import {NodeIcon,IconButton} from './Icons'
import {catalog,operations} from '../data/catalog'
import {parseData,readData,defaultGroup} from '../utils/records'
import {validateConfig} from '../utils/workflow'
import {downloadRows} from '../utils/download'
import {samples} from '../utils/pipeline'
import './inspector.css'

function Source({set,source,attach}) {
  const file=useRef(null)
  const [busy,wait]=useState(false)
  const [error,warn]=useState('')
  const [json,paste]=useState('')
  async function load(promise) {
    wait(true)
    try {
      const data=await promise
      set({source:attach(data)})
      warn('')
      paste('')
    } catch(e) { warn(e.message) }
    finally { wait(false) }
  }
  return <>
    <input type="file" ref={file} hidden accept=".csv,.xlsx,.json" onChange={e=>{
      const f=e.target.files[0]
      if(f) load(readData(f))
      e.target.value=''
    }}/>
    <div className="data-line">
      <button className="button primary" disabled={busy} onClick={()=>file.current.click()}><Upload size={16}/>{busy?'Reading…':'Upload file'}</button>
      {Object.entries(samples).map(([key,data])=><button className="button" key={key} disabled={busy}
        aria-pressed={source===key} onClick={()=>{set({source:key});warn('')}}>{data.name}</button>)}
    </div>
    <p>CSV, XLSX (first sheet) or JSON · 5 MB and 10,000 rows max. Use Workspace to keep uploads on this device. Guests reattach after reload.</p>
    <details><summary>Paste JSON</summary>
      <label className="field">Records<textarea rows={4} value={json} maxLength={5242880} onChange={e=>paste(e.target.value)}/></label>
      <button className="button" disabled={busy} onClick={()=>load(Promise.resolve().then(()=>parseData(json,'Pasted records',true)))}>Load records</button>
    </details>
    {error && <p role="alert" className="danger">{error}</p>}
  </>
}

function MathSettings({step,set,config}) {
  function setOperation(operation) {
    const title = value => value === 'All five' ? 'Calculate All' : value
    set({operation, label:config.label===title(config.operation)?title(operation):config.label})
  }
  return <>
    <div className="math-fields">
      <label className="field">Function<select value={config.operation} onChange={e=>setOperation(e.target.value)}>
        {operations.map(x=><option key={x}>{x}</option>)}
      </select></label>
      <label className="field">Column<select value={config.column} onChange={e=>set({column:e.target.value})}>
        <option value="Auto">Auto ({step.column})</option>
        {config.column!=='Auto' && !step.fields.includes(config.column) && <option value={config.column}>Missing · {config.column}</option>}
        {step.fields.map(f=><option key={f}>{f}</option>)}
      </select></label>
    </div>
    {step.stats && <><div className="metrics">{Object.entries(step.stats).map(([key,value])=>
      <button key={key} aria-pressed={config.operation===key || config.operation==='All five'} onClick={()=>setOperation(key)}>
        {key}<b>{value?.toLocaleString('en-IN',{maximumFractionDigits:6}) ?? '—'}</b>
      </button>)}</div>
      <p>Count includes all {step.input.length} rows. Other functions use {step.valid} numeric cells in {step.column}. The selected result goes to the next step as one row.</p></>}
  </>
}

function ExportSettings({step,set,config,download}) {
  const chosen=config.columns || step.fields
  return <>
    <div className="math-fields">
      <label className="field">File name<input value={config.filename} maxLength={110} onChange={e=>set({filename:e.target.value})}/></label>
      <label className="field">Format<select value={config.format} onChange={e=>set({format:e.target.value})}>
        {['CSV','XLSX','JSON'].map(x=><option key={x}>{x}</option>)}</select></label>
    </div>
    <div className="data-line"><b>Columns</b><button className="trace" onClick={()=>set({columns:undefined})}>Select all</button></div>
    <div className="column-picks">{step.fields.map(f=><label key={f}>
      <input type="checkbox" checked={chosen.includes(f)} onChange={e=>set({columns:e.target.checked?[...chosen,f]:chosen.filter(k=>k!==f)})}/>{f}
    </label>)}</div>
    <button className="button primary" disabled={!!step.error || !chosen.length || !config.filename.trim()} onClick={download}>
      <Download size={16}/>Download {config.format}</button>
  </>
}

export default function Inspector({saveReport,before,after,step,history,change,apply,close,attach,duplicate,remove,edit,previewOnly}) {
  const {node,fields,split,input}=step
  const {config,kind}=node
  const [error,warn]=useState('')
  const [tab,select]=useState('all')
  const [page,setPage]=useState(previewOnly?'rows':'settings')
  const set=patch=>{change({...config,...patch});warn('')}
  const controls=['clean','join','compare','check','analytics','input','calculate','condition','export','preview'].includes(kind)
  const group=config.group || defaultGroup(fields,node)
  const rows=split && tab!=='all'?split[tab]:input
  function checked() {
    const result=validateConfig(kind,kind==='condition'?{...config,group}:config)
    if (step.error && fields.length && !step.error.includes('previous')) throw Error(step.error)
    return result
  }
  async function download() {
    try { await downloadRows(input,fields,checked()) } catch(e) { warn(e.message) }
  }
  return <Dialog title={catalog[kind].name} className={'data-studio inspector'+(kind==='analytics'?' analytics-dialog':'')} close={close}>
    <div className="inspector-tabs">
      <NodeIcon kind={kind}/>
      {controls && <button aria-pressed={page==='settings'} onClick={()=>setPage('settings')}>Settings</button>}
      <button aria-pressed={page==='rows'} onClick={()=>setPage('rows')}>Records · {input.length}</button>
      {!controls && <button onClick={edit}>Edit properties</button>}
    </div>
    {controls && page==='settings' && <>
      <label className="field">Node name<input maxLength={50} value={config.label} onChange={e=>set({label:e.target.value})}/></label>
      {kind==='analytics' && fields.length>0 && !step.error && <Analytics {...{step,set,config,history}}/>}
      {kind==='input' && <Source set={set} source={config.source} attach={attach}/>}
      {kind==='calculate' && <MathSettings {...{step,set,config}}/>}
      {kind==='export' && <ExportSettings {...{step,set,config,download}}/>}
      {tools.includes(kind)&&<Prepare {...{step,config,set,history}}/>}
      {kind==='condition'&&!!fields.length&&<RulePrompt {...{fields,set}}/>}
      {kind==='condition' && !!fields.length && <Rules fields={fields} group={group} change={group=>set({group})}/>}
    </>}
    {step.error && <p className="danger">{step.error}</p>}
    {kind==='condition'&&page==='settings'&&fields.length>0&&<Impact {...{step,before,after,set,saveReport}}/>}
    {split && <div className="buckets">{Object.entries({matched:'True',other:'False',review:'Review'}).map(([k,label])=>
      <button key={k} className={k} aria-pressed={tab===k} onClick={()=>select(tab===k?'all':k)}>{label}<strong>{split[k].length}</strong></button>)}</div>}
    {kind==='email' && <EmailPreview node={node} rows={rows} fields={fields}/>}
    {fields.length>0 && ((kind!=='analytics'&&!tools.includes(kind))||page==='rows') && <Results key={tab+config.source+step.summary} fields={kind==='export' && config.columns ? config.columns.filter(f=>fields.includes(f)) : fields} rows={rows} history={history} configured={kind==='export'}
      label={split && tab!=='all'?({matched:'True',other:'False',review:'Review'})[tab]:'Records'}/>}
    <div className="inspector-foot">
      {error && <p role="alert" className="danger">{error}</p>}
      <div className="data-line">
        <IconButton label="Delete node" className="danger" onClick={remove}><Trash2/></IconButton>
        <IconButton label="Duplicate node" onClick={duplicate}><Copy/></IconButton>
        <button className="button" style={{marginLeft:'auto'}} onClick={close}>{kind==='condition'?'Discard':controls?'Cancel':'Close'}</button>
        {controls && <button className="button primary" onClick={()=>{try{apply(checked())}catch(e){warn(e.message)}}}>{kind==='condition'?'Apply changes':'Save changes'}</button>}
      </div>
    </div>
  </Dialog>
}

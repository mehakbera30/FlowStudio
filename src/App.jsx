import {Cloud} from './components/Cloud'
import {request,runSummary,summary} from './utils/cloud'
import { exportPython } from './utils/python'
import { library } from './data/library'
import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import Inspector from './components/Inspector'
import { pipeline } from './utils/pipeline'
import Header from './components/Header'
import Library from './components/Library'
import Canvas from './components/Canvas'
import ExecutionLog from './components/ExecutionLog'
import { Dialog, ImportDialog, InfoDialog, NameDialog, NodeMenu, Properties, TemplateDialog } from './components/Dialogs'
import { isTrigger, makeNode } from './data/catalog'
import { emptyWorkflow, templates } from './data/templates'
import { addConnection, autoLayout, exportWorkflow, MAX_NODES, removeNode } from './utils/workflow'
import { findSpace } from './utils/layout'
import { useWorkflow } from './hooks/useWorkflow'
import { useSimulation } from './hooks/useSimulation'

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

export default function App({session,logout}) {
  const files=useRef(session.files)
  const editor = useWorkflow(session,files)
  const simulation = useSimulation()
  const { flow } = editor
  const vertical = useMedia('(max-width: 900px) and (orientation: portrait)')
  const compact = useMedia('(max-width: 1050px)')
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const libraryClosed = compact ? !drawer : collapsed


  const [draft,change] = useState(null)
  const [previewOnly,preview] = useState(false)
  const [dialog, setDialog] = useState(session.cloud?'cloud':null)
  const [selection, setSelection] = useState(null)
  const [menu, setMenu] = useState(null)
  const [hand, setHand] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [refit, setRefit] = useState(0)
  const [notice, setNotice] = useState('')
  const search = useRef(null)
  const timeout = useRef(null)
  const selectedNode = flow.nodes.find(n => n.id === selection)

  const graph = useMemo(()=>draft ? {...flow,nodes:flow.nodes.map(n=>
    n.id===selection ? {...n,config:draft} : n)} : flow,[draft,selection,flow])
  const baseline=useMemo(()=>pipeline(flow,files.current),[flow])
  const report=useMemo(()=>graph===flow?baseline:pipeline(graph,files.current),[graph,flow,baseline])
  const comparing=dialog==='inspect'&&selectedNode?.kind==='condition'&&!!draft
  const pendingRun=useRef(null)
  useEffect(()=>{
    if(simulation.status==='done'&&pendingRun.current){
      const snapshot=pendingRun.current
      pendingRun.current=null
      session.items('POST','',snapshot).catch(e=>notify('Could not save run · '+e.message))
    }
  },[simulation.status])
  async function signOut(){
    if(session.cloud){
      if(!editor.saved&&!window.confirm('Leave without saving this draft?'))return
      if(session.mode==='mongo'){
        try{await request('auth/logout','POST',{})}catch(e){return notify(e.message)}
      }
      logout()
    }else if(await editor.save()||window.confirm('Unable to save. Leave without saving?')) logout()
  }
  function attach(data) {
    const key=crypto.randomUUID()
    files.current.set(key,data)
    return key
  }
  function notify(message) {
    clearTimeout(timeout.current)
    setNotice(message)
    timeout.current = setTimeout(() => setNotice(''), 3200)
  }
  function clearSelection() {
    change(null)
    setSelection(null)
    setMenu(null)
  }
  function close() {
    clearSelection()
    setDialog(null)
    setDrawer(false)
  }
  function open(name) {
    close()
    if(name==='data') {
      const source=flow.nodes.find(n=>n.kind==='input') || flow.nodes.find(n=>isTrigger(n.kind))
      if(source?.kind==='input') return inspect(source.id)
      const input=makeNode('input',source?.position || {x:0,y:0},{source:source?'leads':'orders'},source?.id)
      commit({...flow,nodes:source?flow.nodes.map(n=>n===source?input:n):[...flow.nodes,input]},true)
      inspect(input.id)
      return
    }
    setDialog(name)
  }
  function fit() { setRefit(value => value + 1) }
  function resetView() {
    close()
    setLogOpen(false)
    setHand(false)
    simulation.clear()
    fit()
  }
  function commit(next, center = false) {
    if (simulation.running) return
    if (JSON.stringify(next) !== JSON.stringify(flow)) editor.commit(next)
    close()
    simulation.clear()
    if (center) resetView()
  }
  function replaceWorkflow(next) {
    if(session.cloud&&!editor.saved&&editor.canUndo&&!window.confirm('Replace this unsaved draft?'))return
    files.current.clear()
    commit(next,true)
  }
  function undo() {
    if (!editor.canUndo || simulation.running) return
    editor.undo()
    resetView()
  }
  function redo() {
    if (!editor.canRedo || simulation.running) return
    editor.redo()
    resetView()
  }
  async function save() {
    if(session.cloud)return open('cloud')
    notify(await editor.save() ? 'Workflow saved in this browser' : 'Storage unavailable. Export JSON to keep a copy.')
  }
  // A drag carries an exact drop point. Clicks and duplicates need free space.
  function add(key, position, original) {
    const item = library.find(entry => entry.key === key)
    if (!item) return
    const {kind} = item
    if (flow.nodes.length >= MAX_NODES) return notify('This workflow has reached the 100 node limit.')
    const start = isTrigger(kind)
    const positions = flow.nodes.map(n => n.position.x)
    const x = !positions.length ? 0 : start ? Math.min(...positions) - 300 : Math.max(...positions) + 300
    const free = position || findSpace(flow.nodes, original?.position || { x, y: 0 }, vertical)
    const node = makeNode(kind, free, original?.config ?? item.config)
    commit({ ...flow, nodes: [...flow.nodes, node] }, !position)
    setSelection(node.id)
    setHand(false)
  }
  function update(id, patch) {
    commit({ ...flow, nodes: flow.nodes.map(n => n.id === id ? { ...n, ...patch } : n) })
  }
  function removeEdge(id) { commit({ ...flow, edges: flow.edges.filter(e => e.id !== id) }) }
  function connect(connection) {
    try { commit(addConnection(flow, connection)) }
    catch (error) { notify(error.message) }
  }
  function inspect(id,records=false) {
    const kind=flow.nodes.find(n=>n.id===id)?.kind || 'input'
    preview(records)
    change(null)
    setMenu(null)
    setSelection(id)
    setDialog(records || ['clean','join','compare','check','analytics','input','calculate','condition','export','preview'].includes(kind) ? 'inspect':'properties')
  }
  function run() {
    if (simulation.running) return simulation.stop()
    try {
      close()
      setHand(false)
      const problem=[...report.steps.values()].find(s=>s.error)
      if(problem) return notify(problem.node.config.label+' · '+problem.error)
      if(!report.log.length) return notify('Start with Data input or a trigger.')
      if(session.cloud)pendingRun.current=runSummary(flow,report)
      simulation.start(flow,report.log)
      setLogOpen(true)
      fit()
    } catch (error) { notify(error.message) }
  }
  function showLibrary() { setCollapsed(false); setDrawer(true) }
  function hideLibrary() { setCollapsed(true); setDrawer(false) }

  useEffect(() => {
    function shortcut(event) {
      const key = event.key.toLowerCase()
      if (dialog || event.target.matches('input, textarea, select')) return
      if (key === 'escape') { close(); return }
      if (event.ctrlKey || event.metaKey) {
        if (!['s', 'z', 'y'].includes(key)) return
        event.preventDefault()
        if (key === 's') save()
        else if (key === 'y' || event.shiftKey) redo()
        else undo()
        return
      }
      if (key === '/') {
        event.preventDefault()
        showLibrary()
        requestAnimationFrame(() => search.current?.focus())
      }
      if (key === '?') open('help')
      if (key === 'f') fit()
      if (key === 'h' || key === 'v') setHand(key === 'h')
      if (simulation.running) return
      const node = event.target.closest('.react-flow__node')
      const edge = event.target.closest('.react-flow__edge')
      if (key === 'enter' && node && !event.target.closest('button')) inspect(node.dataset.id)
      if (key === 'delete' || key === 'backspace') {
        const id = selection || node?.dataset.id || edge?.dataset.id
        if (!id) return
        event.preventDefault()
        if (flow.nodes.some(n => n.id === id)) commit(removeNode(flow, id))
        else removeEdge(id)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  const nodeActions = {
    close,
    remove: () => commit(removeNode(flow, selection)),
    duplicate: () => add(selectedNode.kind, null, selectedNode),
  }
  return <div className="app">
    <Header code={()=>{try{exportPython(flow)}catch(e){notify(e.message)}}} session={session} {...{ editor, undo, redo, open, run, save }} running={simulation.running}
      exportFile={() => exportWorkflow(flow)}/>
    <div className="workspace">
      {compact && !libraryClosed && <div className="drawer-backdrop" onClick={hideLibrary}/>}
      {!libraryClosed && <Library add={add} close={hideLibrary} help={() => open('help')}
        searchRef={search} running={simulation.running}/>}
      <main>
        <Canvas before={comparing?baseline:null} report={report} flow={graph} {...{ simulation, vertical, add, connect, removeEdge, inspect, selection, clearSelection,
          refit, hand, setHand, libraryClosed, showLibrary }}
          layout={() => commit(autoLayout(flow), true)}
          move={(id, position) => update(id, { position })}
          menu={(id, rect) => { setSelection(id); setMenu(rect) }}
          selectEdge={id => setSelection(selection === id ? null : id)}
          showHint={JSON.stringify(flow) === JSON.stringify(templates[0].flow)}/>
        <ExecutionLog open={logOpen} toggle={() => setLogOpen(!logOpen)} flow={flow} simulation={simulation}/>
      </main>
    </div>
    {dialog==='inspect' && selectedNode && <Inspector saveReport={session.cloud?data=>session.items('POST','',summary(flow.name,data)):null} before={baseline} after={report} {...nodeActions} {...{change,attach,previewOnly}}
      step={report.steps.get(selection)} history={report.history} edit={()=>setDialog('properties')}
      apply={config=>update(selection,{config})}/>}
    {selectedNode && menu && <NodeMenu position={menu} inspect={() => inspect(selection)} {...nodeActions}/>}
    {dialog === 'properties' && selectedNode && <Properties {...nodeActions} node={selectedNode}
      apply={config => update(selection, { config })}/>}
    {dialog==='cloud'&&session.cloud&&<Cloud {...{session,flow,close}} files={files.current} saved={editor.markSaved}
      load={(next,uploads)=>{
        files.current=new Map(uploads)
        editor.restore(next)
        resetView()
      }}/>}
    {dialog==='account'&&<Dialog title="Workspace" close={close}>
      <b>{session.name}</b><p>{session.email||'Guest · workflow settings save locally without encryption.'}</p>
      {session.cloud&&<><p>Cloud copies save settings on demand. Run history includes node names and counts. Files are included only when you choose to save them.</p><button className="button" onClick={()=>open('cloud')}>Cloud workspace</button></>}
      {!session.guest&&!session.cloud&&<><label className="data-line"><input type="checkbox" checked={editor.remember} onChange={e=>editor.keep(e.target.checked)}/>Keep current uploads after refresh</label>
      <p>Encrypted on this browser. Turn this off to remove saved uploads. Files in use stay available until you sign out. Switching workflows replaces your saved workspace.</p>
      <p role="status">{editor.saved?'Saved locally':'Saving or storage unavailable'}</p></>}
      <div className="dialog-actions"><button className="button" onClick={close}>Close</button>
        <button className="button primary" onClick={signOut}>Sign out</button></div>
    </Dialog>}
    {dialog === 'import' && <ImportDialog close={close} apply={parsed => {
      replaceWorkflow(parsed)
      notify('Imported ' + parsed.name)
    }}/>}
    {dialog === 'templates' && <TemplateDialog choose={replaceWorkflow} close={close}/>}
    {dialog === 'rename' && <NameDialog close={close} current={flow.name} apply={name => commit({ ...flow, name })}/>}
    {dialog === 'new' && <NameDialog close={close} apply={name => replaceWorkflow({ ...emptyWorkflow, name })}/>}
    {(dialog === 'help' || dialog === 'about') && <InfoDialog about={dialog === 'about'} close={close}/>}
    {notice && <div className="notice" role="status">{notice}<button aria-label="Dismiss" onClick={() => setNotice('')}><X size={16}/></button></div>}
  </div>
}

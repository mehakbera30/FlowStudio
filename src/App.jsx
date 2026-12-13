import { library } from './data/library'
import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import Inspector from './components/Inspector'
import { pipeline } from './utils/pipeline'
import Header from './components/Header'
import Library from './components/Library'
import Canvas from './components/Canvas'
import ExecutionLog from './components/ExecutionLog'
import { ImportDialog, InfoDialog, NameDialog, NodeMenu, Properties, TemplateDialog } from './components/Dialogs'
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

export default function App() {
  const editor = useWorkflow()
  const simulation = useSimulation()
  const { flow } = editor
  const vertical = useMedia('(max-width: 900px) and (orientation: portrait)')
  const compact = useMedia('(max-width: 1050px)')
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const libraryClosed = compact ? !drawer : collapsed

  const files = useRef(new Map())
  const [draft,change] = useState(null)
  const [previewOnly,preview] = useState(false)
  const [dialog, setDialog] = useState(null)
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
  const report = useMemo(()=>pipeline(graph,files.current),[graph])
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
  function save() {
    notify(editor.save() ? 'Workflow saved in this browser' : 'Storage unavailable. Export JSON to keep a copy.')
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
    setDialog(records || ['analytics','input','calculate','condition','export','preview'].includes(kind) ? 'inspect':'properties')
  }
  function run() {
    if (simulation.running) return simulation.stop()
    try {
      close()
      setHand(false)
      const problem=[...report.steps.values()].find(s=>s.error)
      if(problem) return notify(problem.node.config.label+' · '+problem.error)
      if(!report.log.length) return notify('Start with Data input or a trigger.')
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
    <Header {...{ editor, undo, redo, open, run, save }} running={simulation.running}
      exportFile={() => exportWorkflow(flow)}/>
    <div className="workspace">
      {compact && !libraryClosed && <div className="drawer-backdrop" onClick={hideLibrary}/>}
      {!libraryClosed && <Library add={add} close={hideLibrary} help={() => open('help')}
        searchRef={search} running={simulation.running}/>}
      <main>
        <Canvas report={report} flow={graph} {...{ simulation, vertical, add, connect, removeEdge, inspect, selection, clearSelection,
          refit, hand, setHand, libraryClosed, showLibrary }}
          layout={() => commit(autoLayout(flow), true)}
          move={(id, position) => update(id, { position })}
          menu={(id, rect) => { setSelection(id); setMenu(rect) }}
          selectEdge={id => setSelection(selection === id ? null : id)}
          showHint={JSON.stringify(flow) === JSON.stringify(templates[0].flow)}/>
        <ExecutionLog open={logOpen} toggle={() => setLogOpen(!logOpen)} flow={flow} simulation={simulation}/>
      </main>
    </div>
    {dialog==='inspect' && selectedNode && <Inspector {...nodeActions} {...{change,attach,previewOnly}}
      step={report.steps.get(selection)} history={report.history} edit={()=>setDialog('properties')}
      apply={config=>update(selection,{config})}/>}
    {selectedNode && menu && <NodeMenu position={menu} inspect={() => inspect(selection)} {...nodeActions}/>}
    {dialog === 'properties' && selectedNode && <Properties {...nodeActions} node={selectedNode}
      apply={config => update(selection, { config })}/>}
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

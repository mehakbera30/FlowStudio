import { useLayoutEffect, useRef, useState } from 'react'
import { Background, MiniMap, ReactFlow, useReactFlow } from '@xyflow/react'
import { Blocks, PanelLeftOpen, Plus } from 'lucide-react'
import { catalog } from '../data/catalog'
import { displayPosition, savedPosition, fitViewport, WIDTH, HEIGHT } from '../utils/layout'
import FlowNode from './FlowNode'
import FlowEdge from './FlowEdge'
import CanvasTools from './CanvasTools'
import { IconButton } from './Icons'

const nodeTypes = { step: FlowNode }
const edgeTypes = { link: FlowEdge }

export default function Canvas({
  before, report, flow, simulation, vertical, add, connect, removeEdge, move, inspect, menu, selection,
  selectEdge, clearSelection, refit, hand, setHand, layout, libraryClosed, showLibrary, showHint,
}) {
  const wrapper = useRef(null)
  const { setViewport, viewportInitialized, screenToFlowPosition, setCenter, getZoom } = useReactFlow()
  const [drag, setDrag] = useState(null)
  const { running, completed, active, status } = simulation

  // Fit on a template change or workspace resize, but never while dragging.
  const currentNodes = useRef(flow.nodes)
  currentNodes.current = flow.nodes
  function fit(duration = 200) {
    const { clientWidth, clientHeight } = wrapper.current
    const view = fitViewport(currentNodes.current, clientWidth, clientHeight, vertical)
    setViewport(view, { duration })
  }
  useLayoutEffect(() => {
    if (!viewportInitialized) return
    fit(0)
    const observer = new ResizeObserver(() => fit(0))
    observer.observe(wrapper.current)
    return () => observer.disconnect()
  }, [viewportInitialized, refit, vertical])

  const nodes = flow.nodes.map(n => ({
    id: n.id, type: 'step', width: WIDTH, height: HEIGHT,
    position: drag?.id === n.id ? drag.position : displayPosition(n.position, vertical),
    ariaLabel: n.config.label + ', edit properties',
    data: {
      ...n, prior:before?.steps.get(n.id), step:report.steps.get(n.id), inspect, vertical, openMenu: menu, selected: selection === n.id,
      hint: showHint && n.id === 'n0' && !vertical && !drag && status === 'idle',
      state: active?.id === n.id ? 'running' : completed.some(s => s.id === n.id) ? 'complete'
        : status === 'done' ? 'skipped' : '',
    },
  }))
  const edges = flow.edges.map(edge => {
    const branch = edge.sourceHandle === 'out' ? null : edge.sourceHandle
    const color = branch === 'true' ? '#58dba1' : branch === 'false' ? '#fb8494' : '#a99aea'
    return {
      ...edge, type: 'link',
      data: {
        color, branch, count:before ? (before.edges.get(edge.id)?.length??'–')+' → '+(report.edges.get(edge.id)?.length??'–') : report.edges.get(edge.id)?.length, active: active?.incoming.includes(edge.id),
        done: completed.some(s => s.incoming.includes(edge.id)),
        selected: selection === edge.id, remove: () => removeEdge(edge.id),
      },
    }
  })

  function drop(event) {
    event.preventDefault()
    const kind = event.dataTransfer.getData('application/flowstudio')
    if (running || !kind) return
    const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })
    add(kind, savedPosition({ x: point.x - WIDTH / 2, y: point.y - HEIGHT / 2 }, vertical))
  }

  return <div className={'canvas' + (hand ? ' hand' : '')} ref={wrapper}
    onDrop={drop} onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' }}>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
      minZoom={0.12} maxZoom={2.2}
      deleteKeyCode={null} multiSelectionKeyCode={null} selectionKeyCode={null}
      onPaneClick={clearSelection} onMoveStart={e => { if (e) clearSelection() }}
      onNodeClick={(event, node) => {
        if (!hand && !running && !event.target.closest('.react-flow__handle')) inspect(node.id)
      }}
      onEdgeClick={(_, e) => !hand && !running && selectEdge(e.id)}
      onNodeDragStart={clearSelection} onNodeDrag={(_, n) => setDrag({ id: n.id, position: n.position })}
      onNodeDragStop={(_, n) => { setDrag(null); move(n.id, savedPosition(n.position, vertical)) }}
      nodesDraggable={!hand && !running} nodesConnectable={!hand && !running}
      elementsSelectable={!hand && !running} nodesFocusable={!hand && !running} edgesFocusable={!hand && !running}
      onConnect={connect} connectOnClick connectionRadius={32} connectionLineStyle={{ stroke: '#bbfc74', strokeWidth: 2.5 }}
      zoomOnDoubleClick={false} panOnDrag>
      <Background color="#35363f" gap={23} size={2.05} />
      {!!nodes.length && <MiniMap nodeColor={n => catalog[n.data.kind].color} nodeBorderRadius={8}
        maskColor="#09090c99" maskStrokeColor="#494b56" maskStrokeWidth={1.2}
        bgColor="#202126" zoomable pannable offsetScale={14}
        onClick={(_, p) => setCenter(p.x, p.y, { zoom: getZoom(), duration: 200 })} />}
    </ReactFlow>
    {libraryClosed && <IconButton className="open-library" label="Open node library" onClick={showLibrary}>
      <PanelLeftOpen className="desktop-only"/><Plus className="mobile-only"/>
    </IconButton>}
    {!nodes.length && <div className="blank"><Blocks size={32}/><h2>Start with Data input</h2>
      <p>Drag a node here or choose one in the library.</p>
      {libraryClosed && <button className="button" onClick={showLibrary}>Open node library</button>}
    </div>}
    <CanvasTools hand={hand} setHand={setHand} layout={layout} fit={() => fit()} running={running} empty={!nodes.length}/>
  </div>
}

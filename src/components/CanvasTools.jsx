import { Hand, Maximize, Minus, MousePointer2, Plus, Workflow } from 'lucide-react'
import { useReactFlow, useStore } from '@xyflow/react'
import { IconButton } from './Icons'

export default function CanvasTools({ hand, setHand, layout, fit, running, empty }) {
  const { zoomIn, zoomOut, zoomTo } = useReactFlow()
  const zoom = useStore(state => state.transform[2])
  return <div className="canvas-tools">
    <IconButton label="Select (V)" aria-pressed={!hand} onClick={() => setHand(false)}><MousePointer2 fill="currentColor"/></IconButton>
    <IconButton label="Pan (H)" aria-pressed={hand} onClick={() => setHand(true)}><Hand/></IconButton>
    <span className="separator"/>
    <IconButton label="Zoom out" onClick={() => zoomOut({ duration: 160 })}><Minus/></IconButton>
    <button className="zoom-value" title="Reset zoom" onClick={() => zoomTo(1, { duration: 170 })}>{Math.round(zoom * 100)}%</button>
    <IconButton label="Zoom in" onClick={() => zoomIn({ duration: 160 })}><Plus/></IconButton>
    <span className="separator"/>
    <IconButton label="Fit view (F)" onClick={fit}><Maximize/></IconButton>
    <IconButton label="Auto layout" onClick={layout} disabled={empty || running}><Workflow/></IconButton>
  </div>
}

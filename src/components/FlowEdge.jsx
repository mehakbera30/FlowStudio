import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react'
import { Trash2 } from 'lucide-react'

export default function FlowEdge(props) {
  const [path, x, y] = getBezierPath({ ...props, curvature: 0.4 })
  const { color, branch, count, active, done, selected, remove } = props.data
  const stroke = active || done || selected ? '#b8fa6a' : color
  return <>
    <BaseEdge id={props.id} path={path} style={{ stroke, strokeWidth: selected || active ? 3.6 : 2.3 }}
      interactionWidth={24}/>
    {active && <path d={path} className="active-edge" />}
    {(branch || selected || count!=null) && <EdgeLabelRenderer>
      <div className="edge-label nodrag nopan" style={{ color, transform: 'translate(-50%, -50%) translate(' + x + 'px,' + y + 'px)' }}>
        {selected ? <button title="Delete connection" aria-label="Delete connection" onClick={remove}><Trash2 size={16}/></button>
          : <span>{branch ? (branch==='true'?'True':'False') : ''}{branch && count!=null?' · ':''}{count}</span>}
      </div>
    </EdgeLabelRenderer>}
  </>
}

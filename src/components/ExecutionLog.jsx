import { useRef, useEffect } from 'react'
import { Box, Check, ChevronUp, Cable, LoaderCircle, SquareTerminal, Trash2 } from 'lucide-react'
import { IconButton, NodeIcon } from './Icons'

export default function ExecutionLog({ open, toggle, flow, simulation }) {
  const { status, completed, active, running, clear } = simulation
  const list = useRef(null)
  const skipped = flow.nodes.length - completed.length
  const messages = {
    idle: '', running: 'Simulating…', stopped: 'Stopped',
    done: completed.length + ' completed' + (skipped ? ' · ' + skipped + ' skipped' : ''),
  }
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [completed.length, open])

  return <section className={'execution' + (open ? ' expanded' : '')}>
    <div className="log-bar">
      <button onClick={toggle} aria-expanded={open}>
        <SquareTerminal size={17}/>Execution log<ChevronUp size={15}/>
      </button>
      <span role="status" className={'run-status ' + status}>{messages[status]}</span>
      {!open && <div className="stats">
        <Box size={15}/>{flow.nodes.length} {flow.nodes.length === 1 ? 'node' : 'nodes'}
        <span className="separator"/>
        <Cable size={15}/>{flow.edges.length} {flow.edges.length === 1 ? 'connection' : 'connections'}
      </div>}
      {open && !running && status !== 'idle' && <IconButton label="Clear log" onClick={clear}><Trash2/></IconButton>}
    </div>
    {open && <div className="log-content" ref={list}>
      <p>{status === 'idle' ? 'Run a workflow to preview its steps here.' : 'Simulation only. No external actions were performed.'}</p>
      {[...completed, ...(active ? [active] : [])].map(step =>
        <div className="log-row" key={step.id}>
          {step === active ? <LoaderCircle className="spin" size={16}/> : <Check color="#b8fa6a" size={16}/>}
          <NodeIcon kind={step.kind} size={15}/>
          <strong>{step.name}</strong>
          <span>{step === active ? 'Running…' : step.message}</span>
        </div>)}
      {status === 'done' && skipped > 0 && <p>Skipped · {flow.nodes.filter(n => !completed.some(s => s.id === n.id))
        .map(n => n.config.label).join(', ')} (inactive branch or disconnected)</p>}
    </div>}
  </section>
}

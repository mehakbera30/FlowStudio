import { useEffect } from 'react'
import { Handle, Position, useUpdateNodeInternals } from '@xyflow/react'
import { Check, Ellipsis, LoaderCircle, Zap } from 'lucide-react'
import { catalog, isTrigger } from '../data/catalog'
import { NodeIcon, IconButton } from './Icons'

function StartHint() {
  return <div className="start-hint" aria-hidden="true">
    Start here
    <svg viewBox="0 0 72 67" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3C5 19 10 35 29 34C49 33 43 15 32 22C18 31 36 54 59 58"/>
      <path d="m50 48 11 11-14 3"/>
    </svg>
  </div>
}

export default function FlowNode({ id, data, isConnectable }) {
  const { kind, config, vertical, state, hint, openMenu, selected } = data
  const updateHandles = useUpdateNodeInternals()
  useEffect(() => { updateHandles(id) }, [id, vertical, kind, updateHandles])
  const definition = catalog[kind]
  const trigger = isTrigger(kind)
  const outputs = kind==='export'?[]:kind === 'condition' ? ['true', 'false'] : ['out']
  const summary = data.step.summary
  return <article className={'flow-card ' + state + (selected ? ' chosen' : '')}
    style={{ '--tint': definition.color }}>
    {hint && <StartHint/>}
    {!trigger && <Handle type="target" position={vertical ? Position.Top : Position.Left}
      isConnectable={isConnectable} isConnectableStart={false} title="Connect an incoming step" />}
    <div className="card-top">
      <NodeIcon kind={kind} size={24}/>
      <button className={'row-count nodrag'+(data.step.error?' problem':'')} disabled={!isConnectable}
        title="Inspect incoming records" onClick={e=>{e.stopPropagation();data.inspect(id,true)}}>
        {data.step.error?'Check':data.step.input.length===1?'1 row':data.step.input.length+' rows'}</button>
      <IconButton className="nodrag" label={'Options for ' + config.label} disabled={!isConnectable}
        onClick={e => { e.stopPropagation(); openMenu(id, e.currentTarget.getBoundingClientRect()) }}>
        <Ellipsis size={20}/>
      </IconButton>
    </div>
    <strong title={config.label}>{config.label}</strong>
    <p className={data.step.error?'danger':kind==='calculate'?'amount':''} title={summary}>{summary}</p>
    {state === 'complete' && <span className="run-mark"><Check size={15} strokeWidth={3}/></span>}
    {state === 'running' && <span className="run-mark"><LoaderCircle className="spin" size={16}/></span>}
    {outputs.map(port => {
      const offset = port === 'out' ? '50%' : port === 'true' ? '29%' : '71%'
      return <Handle key={port} id={port} type="source" className={'port-' + port}
        position={vertical ? Position.Bottom : Position.Right}
        style={{ [vertical ? 'left' : 'top']: offset }}
        title={port === 'out' ? 'Connect to the next step' : 'Connect ' + port + ' branch'}
        isConnectable={isConnectable} isConnectableEnd={false}/>
    })}
  </article>
}

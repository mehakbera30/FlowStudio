import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Copy, FilePlus2, Pencil, Trash2, Upload, X } from 'lucide-react'
import { catalog } from '../data/catalog'
import { emptyWorkflow, templates } from '../data/templates'
import { parseWorkflow, validateConfig } from '../utils/workflow'
import { IconButton, NodeIcon } from './Icons'

export function Dialog({ title, close, className = '', children, visible = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const element = ref.current
    if (visible) element.showModal()
    return () => element.close()
  }, [visible])
  return <dialog ref={ref} aria-label={title} className={className}
    onCancel={close} onClick={e => { if (e.target === ref.current) close() }}>
    <div className="dialog-content">
      <div className="panel-title">
        <h2>{title}</h2><IconButton label="Close" onClick={close}><X/></IconButton>
      </div>
      {children}
    </div>
  </dialog>
}

export function Properties({ node, close, apply, remove, duplicate }) {
  const [error, setError] = useState('')
  const definition = catalog[node.kind]
  const fields = [{ key: 'label', label: 'Node name' }, ...definition.fields]
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const config = {}
    for (const field of fields) {
      const value = data.get(field.key)
      config[field.key] = field.type === 'number' ? Number(value) : value
    }
    try { apply(validateConfig(node.kind, config)) }
    catch (e) { setError(e.message) }
  }

  return <Dialog title="Node properties" className="properties" close={close}>
    <div className="node-heading"><NodeIcon kind={node.kind} size={22}/><strong>{definition.name}</strong>
      <span>{definition.group}</span>
    </div>
    <p>{definition.help}</p>
    <form onSubmit={submit}>
      {fields.map(field => {
        const attrs = { name: field.key, defaultValue: node.config[field.key], required: true }
        return <label key={field.key} className="field">{field.label}
          {field.options ? <div className="select">
            <select {...attrs}>{field.options.map(option => <option key={option}>{option}</option>)}</select>
            <ChevronDown size={16}/>
          </div> : field.type === 'textarea' ? <textarea {...attrs} rows={4} maxLength={1000}/> :
            <input {...attrs} type={field.type || 'text'} min={field.min} max={field.max}
              maxLength={field.key === 'label' ? 50 : 160}/>}
        </label>
      })}
      {error && <p className="danger" role="alert">{error}</p>}
      <div className="dialog-actions">
        <IconButton label="Delete node" className="danger" onClick={remove}><Trash2/></IconButton>
        <IconButton label="Duplicate node" onClick={duplicate}><Copy/></IconButton>
        <button className="button primary" type="submit">Save changes</button>
      </div>
    </form>
  </Dialog>
}

export function NodeMenu({ position, close, inspect, duplicate, remove }) {
  const style = { top: Math.max(8, Math.min(position.bottom + 5, window.innerHeight - 144)),
    left: Math.max(8, Math.min(position.left, window.innerWidth - 198)) }
  return <div className="menu-backdrop" onClick={close}>
    <div className="menu node-menu" style={style} onClick={e => e.stopPropagation()}>
      <button onClick={inspect}><Pencil/>Edit properties</button>
      <button onClick={duplicate}><Copy/>Duplicate</button>
      <button className="danger" onClick={remove}><Trash2/>Delete node</button>
    </div>
  </div>
}

export function TemplateDialog({ choose, close }) {
  return <Dialog title="Workflow templates" className="template-dialog" close={close}>
    <p>Choose a starting point. You can undo the switch.</p>
    {[...templates].reverse().map(({ description, flow }) =>
      <button className="template" key={flow.name} onClick={() => choose(flow)}>
        <span className="template-icons">{flow.nodes.map(n => <NodeIcon key={n.id} kind={n.kind} size={17}/>)}</span>
        <strong>{flow.name}</strong>
        <span>{description}</span>
      </button>)}
    <button className="button new-flow" onClick={() => choose(emptyWorkflow)}><FilePlus2 size={17}/>Start from scratch</button>
  </Dialog>
}

export function ImportDialog({ close, apply }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const file = useRef(null)
  async function chooseFile(event) {
    const selected = event.target.files[0]
    if (!selected) return
    event.target.value = ''
    setText('')
    setError('')
    if (selected.size > 1024 * 1024) return setError('Choose a JSON file smaller than 1 MB.')
    try { setText(await selected.text()) }
    catch { setError('Could not read the selected file.') }
  }
  function submit(event) {
    event.preventDefault()
    try { apply(parseWorkflow(text)) }
    catch (e) { setError(e.message) }
  }

  return <Dialog title="Import JSON" close={close}>
    <p>Open a FlowStudio file or paste its JSON. You can undo the import.</p>
    <input ref={file} type="file" accept=".json,application/json" onChange={chooseFile} hidden/>
    <button className="button" onClick={() => file.current.click()}><Upload size={16}/>Choose file</button>
    <form onSubmit={submit}>
      <label className="field">Workflow JSON
        <textarea className="json" rows={7} value={text} spellCheck={false} maxLength={1048576}
          placeholder="Paste your exported workflow here" onChange={e => { setText(e.target.value); setError('') }}/>
      </label>
      {error && <p role="alert" className="danger">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button" onClick={close}>Cancel</button>
        <button type="submit" className="button primary" disabled={!text.trim()}>Import workflow</button>
      </div>
    </form>
  </Dialog>
}

export function NameDialog({ current, close, apply }) {
  const [name, setName] = useState(current || '')
  return <Dialog title={current ? 'Rename workflow' : 'New workflow'} close={close}>
    <form onSubmit={e => { e.preventDefault(); if (name.trim()) apply(name.trim()) }}>
      <label className="field">Workflow name
        <input autoFocus value={name} required placeholder="My workflow" maxLength={64} onChange={e => setName(e.target.value)}/>
      </label>
      {!current && <p>This replaces the current canvas. Export a copy to keep both workflows.</p>}
      <div className="dialog-actions">
        <button type="button" className="button" onClick={close}>Cancel</button>
        <button type="submit" className="button primary" disabled={!name.trim()}>{current ? 'Rename' : 'Create workflow'}</button>
      </div>
    </form>
  </Dialog>
}

export function InfoDialog({ about, close }) {
  if (about) return <Dialog title="About FlowStudio" close={close}>
    <div className="byline"><span className="avatar">MB</span><div><strong>Mehak Bera</strong><p>Frontend developer</p></div></div>
    <p>FlowStudio is a visual workflow builder built with React, Vite, JavaScript and React Flow.</p>
    <p>All runs are simulated. Your current workflow is saved in this browser. Use the workflow menu to export a portable JSON copy.</p>
  </Dialog>
  return <Dialog title="Help & shortcuts" close={close}>
    <section className="instructions">
      <p><b>Add a node</b> by dragging it from the library or tapping its name. Begin with Data input for spreadsheets, or Webhook for one simulated event.</p>
      <p><b>Connect steps</b> by dragging from an output dot to an input dot. You can also tap the two dots in order. Green means true and pink means false.</p>
      <p><b>Edit a node</b> by clicking it. To disconnect steps, select a line and choose the trash icon.</p>
      <p><b>Click Data input</b> to load a file. Click a Condition to edit rules or a row count to trace records. Calculate summarizes a branch into one row. Click Export to download.</p>
      <p><b>Run workflow</b> previews the connected steps. Change the trigger’s score to explore both branches. No messages or requests are sent.</p>
      <p><b>Keep a copy</b> with Export JSON in the workflow name menu. Autosave remembers one workflow on this device.</p>
    </section>
    <div className="shortcuts">
      {['Undo|Ctrl Z', 'Redo|Ctrl Shift Z', 'Save locally|Ctrl S', 'Find a node|/', 'Fit view|F', 'Select / Pan|V / H', 'Close|Esc'].map(item => {
        const [name, key] = item.split('|')
        return <div key={name}>{name}<kbd>{key}</kbd></div>
      })}
    </div>
  </Dialog>
}

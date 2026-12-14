import { useRef, useState, useEffect } from 'react'
import {
  Table2, ChevronDown, CloudCheck, CloudOff, Download, FilePlus2, LayoutTemplate,
  MoreHorizontal, Pencil, Play, Redo2, Save, Square, Undo2, Upload,
} from 'lucide-react'
import { IconButton } from './Icons'

export default function Header({ code, session, editor, undo, redo, open, run, running, exportFile, save }) {
  const [menu, setMenu] = useState(false)
  const header = useRef(null)
  useEffect(() => {
    function close(event) {
      if (!header.current?.contains(event.target) || event.key === 'Escape') setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])

  const dataLabel=editor.flow.nodes.some(n=>n.kind==='input')?'Input data':editor.flow.nodes.some(n=>['webhook','schedule'].includes(n.kind))?'Use data input':'Add input'
  return <header className="topbar">
    <div className="brand"><img src="/flow.svg" width="34" alt="" /><span>FlowStudio</span></div>
    <div className="workflow-name" ref={header}>
      <button className="title-button" disabled={running} onClick={() => setMenu(!menu)}
        title="Workflow menu" aria-haspopup="true" aria-expanded={menu}>
        <span>{editor.flow.name}</span><ChevronDown size={16}/>
      </button>
      {menu && <div className="menu workflow-menu" onClick={() => setMenu(false)}>
        <button onClick={() => open('rename')}><Pencil/>Rename workflow</button>
        <button onClick={() => open('new')}><FilePlus2/>New workflow</button>
        <button onClick={save}><Save/>{session.cloud?'Cloud workspace':'Save locally'}<kbd>Ctrl S</kbd></button>
        <hr/>
        <button onClick={() => open('import')}><Upload/>Import JSON</button>
        <button onClick={code}><Download/>Export Python</button>
        <button onClick={exportFile}><Download/>Export JSON</button>
        <hr/>
        <button onClick={() => open('account')}>Workspace &amp; sign out</button>
        <button onClick={() => open('help')}><MoreHorizontal/>Help &amp; shortcuts</button>
      </div>}
    </div>
    <button type="button" className="save-status flow-save-action"
      disabled={running} onClick={save}
      style={{background:'transparent',border:0,cursor:running?'wait':'pointer',pointerEvents:'auto',minHeight:32}}
      title={session.cloud?'Open cloud workspace':'Save locally'}
      aria-label={(session.cloud?'Open cloud workspace':'Save locally') + (editor.saved?' — saved':' — unsaved')}>
      {editor.saved ? <CloudCheck size={17}/> : <CloudOff size={17}/>}
      {editor.saved?'Saved':'Unsaved'} · {session.cloud?'Cloud':'Local'}
    </button>
    <div className="header-actions">
      <IconButton label="Undo (Ctrl+Z)" onClick={undo} disabled={!editor.canUndo || running}><Undo2/></IconButton>
      <IconButton label="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!editor.canRedo || running}><Redo2/></IconButton>
      <span className="separator"/>
      {session.cloud&&<IconButton label="Cloud workspace" className="cloud-open" disabled={running} onClick={()=>open('cloud')}><CloudCheck/></IconButton>}
      <button className="button data-btn" title={dataLabel} aria-label={dataLabel} disabled={running} onClick={() => open('data')}><Table2 size={17}/><span>{dataLabel}</span></button>
      <button className="button templates-btn" title="Templates" aria-label="Templates" onClick={() => open('templates')} disabled={running}>
        <LayoutTemplate size={17}/><span>Templates</span>
      </button>
      <button className={'button primary run-btn' + (running ? ' stop' : '')} onClick={run} aria-label={running ? 'Stop run' : 'Run workflow'}>
        {running ? <><Square size={14} fill="currentColor"/>Stop</> : <><Play size={16} fill="currentColor"/>Run<span> workflow</span></>}
      </button>
      <button className="avatar" title="Workspace and sign out" aria-label="Workspace and sign out" onClick={() => open('account')}>{session.name.slice(0,2).toUpperCase()}</button>
    </div>
  </header>
}

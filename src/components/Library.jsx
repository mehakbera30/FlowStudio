import { useState } from 'react'
import { ChevronDown, CircleHelp, GripVertical, Keyboard, PanelLeftClose, Search, X } from 'lucide-react'
import { searchNodes } from '../data/library'
import { NodeIcon, IconButton } from './Icons'

export default function Library({ add, close, help, searchRef, running }) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState({})
  const matches = searchNodes(query)

  return <aside className="library" aria-label="Node library">
    <div className="library-top">
      <div className="panel-title"><h2>Node library</h2>
        <IconButton label="Close library" onClick={close}><PanelLeftClose/></IconButton>
      </div>
      <label className="search">
        <Search size={17}/>
        <input ref={searchRef} aria-label="Search nodes" placeholder="Search nodes, avg, sum…" value={query}
          onChange={e => setQuery(e.target.value)} onKeyDown={e => {
            if (e.key === 'Escape') { setQuery(''); e.target.blur() }
            if (e.key === 'Enter' && matches.length && !running) add(matches[0].key)
          }}/>
        {query ? <IconButton label="Clear search" onClick={() => setQuery('')}><X/></IconButton> : <kbd>/</kbd>}
      </label>
    </div>
    <div className="groups">
      {['Triggers', 'Analytics', 'Prepare', 'Mathematics', 'Logic', 'Actions'].map(group => {
        const items = matches.filter(item => item.group === group)
        const expanded = !collapsed[group] || !!query
        if (!items.length) return null
        return <section key={group}>
          <button className="group-label" aria-expanded={expanded}
            onClick={() => { if (!query) setCollapsed({ ...collapsed, [group]: !expanded }) }}>
            {group}{!query && <ChevronDown size={14}/>}
          </button>
          {expanded && items.map(item =>
            <button className="library-item" key={item.key} disabled={running}
              title={'Drag to the canvas or click to add ' + item.name}
              draggable={!running} onClick={() => add(item.key)}
              onDragStart={event => {
                event.dataTransfer.setData('application/flowstudio', item.key)
                event.dataTransfer.effectAllowed = 'copy'
              }}>
              {item.symbol ? <span className="node-icon" aria-hidden="true" style={{'--tint':'#bd94ff',fontWeight:650}}>{item.symbol}</span> : <NodeIcon kind={item.kind} />}
              {item.name}
              <GripVertical className="grip" size={16} />
            </button>)}
        </section>
      })}
      {!matches.length && <div className="no-results">No matching nodes</div>}
    </div>
    <button className="help" onClick={help}><CircleHelp size={18}/>Help &amp; shortcuts<Keyboard size={18}/></button>
  </aside>
}

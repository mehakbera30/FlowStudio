import { useState } from 'react'
import { ChevronDown, CircleHelp, GripVertical, Keyboard, PanelLeftClose, Search, X } from 'lucide-react'
import { catalog } from '../data/catalog'
import { NodeIcon, IconButton } from './Icons'

export default function Library({ add, close, help, searchRef, running }) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState({})
  const matches = Object.entries(catalog).filter(([, item]) =>
    (item.name + ' ' + item.group).toLowerCase().includes(query.trim().toLowerCase()))

  return <aside className="library" aria-label="Node library">
    <div className="library-top">
      <div className="panel-title"><h2>Node library</h2>
        <IconButton label="Close library" onClick={close}><PanelLeftClose/></IconButton>
      </div>
      <label className="search">
        <Search size={17}/>
        <input ref={searchRef} aria-label="Search nodes" placeholder="Search nodes..." value={query}
          onChange={e => setQuery(e.target.value)} onKeyDown={e => {
            if (e.key === 'Escape') { setQuery(''); e.target.blur() }
            if (e.key === 'Enter' && matches.length && !running) add(matches[0][0])
          }}/>
        {query ? <IconButton label="Clear search" onClick={() => setQuery('')}><X/></IconButton> : <kbd>/</kbd>}
      </label>
    </div>
    <div className="groups">
      {['Triggers', 'Logic', 'Actions'].map(group => {
        const items = matches.filter(([, item]) => item.group === group)
        const expanded = !collapsed[group] || !!query
        if (!items.length) return null
        return <section key={group}>
          <button className="group-label" aria-expanded={expanded}
            onClick={() => { if (!query) setCollapsed({ ...collapsed, [group]: !expanded }) }}>
            {group}{!query && <ChevronDown size={14}/>}
          </button>
          {expanded && items.map(([kind, item]) =>
            <button className="library-item" key={kind} disabled={running}
              title={'Drag to the canvas or click to add ' + item.name}
              draggable={!running} onClick={() => add(kind)}
              onDragStart={event => {
                event.dataTransfer.setData('application/flowstudio', kind)
                event.dataTransfer.effectAllowed = 'copy'
              }}>
              <NodeIcon kind={kind} />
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

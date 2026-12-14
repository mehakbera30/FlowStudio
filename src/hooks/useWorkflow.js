import { useState, useEffect, useRef } from 'react'
import { discountTemplate } from '../data/templates.js'
import { parseWorkflow } from '../utils/workflow.js'

const storageKey = 'flowstudio.workflow.v1'

function load() {
  try {
    const text = localStorage.getItem(storageKey)
    if (text) return parseWorkflow(text)
  } catch { /* A blocked or unreadable store should not prevent editing. */ }
  return discountTemplate.flow
}

export function useWorkflow(session,files) {
  const [flow, setFlow] = useState(()=>session.guest?load():session.flow||discountTemplate.flow)
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [saved, setSaved] = useState(false)

  const [remember,keep]=useState(!!session.remember)
  const [stored,markSaved]=useState(null)
  function restore(next){
    setFlow(next)
    setPast([])
    setFuture([])
    markSaved(next)
  }
  const generation=useRef(0)
  async function save() {
    const ticket=++generation.current
    setSaved(false)
    try {
      if(session.guest) localStorage.setItem(storageKey,JSON.stringify(flow))
      else await session.save(flow,files.current,remember)
      if(ticket===generation.current)setSaved(true)
      return true
    } catch {return false}
  }
  useEffect(()=>{if(!session.cloud)save()},[flow,remember])

  function commit(next) {
    setPast([...past.slice(-49), flow])
    setFlow(next)
    setFuture([])
  }
  function undo() {
    if (!past.length) return
    setFuture([...future, flow])
    setFlow(past.at(-1))
    setPast(past.slice(0, -1))
  }
  function redo() {
    if (!future.length) return
    setPast([...past, flow])
    setFlow(future.at(-1))
    setFuture(future.slice(0, -1))
  }
  return { remember,keep,flow, commit, undo, redo, canUndo: !!past.length, canRedo: !!future.length, saved:session.cloud?stored===flow:saved, save,markSaved,restore }
}

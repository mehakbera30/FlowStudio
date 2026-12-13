import { useState, useEffect } from 'react'
import { ordersTemplate } from '../data/templates.js'
import { parseWorkflow } from '../utils/workflow.js'

const storageKey = 'flowstudio.workflow.v1'

function load() {
  try {
    const text = localStorage.getItem(storageKey)
    if (text) return parseWorkflow(text)
  } catch { /* A blocked or unreadable store should not prevent editing. */ }
  return ordersTemplate.flow
}

export function useWorkflow() {
  const [flow, setFlow] = useState(load)
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [saved, setSaved] = useState(false)

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(flow))
      setSaved(true)
      return true
    } catch {
      setSaved(false)
      return false
    }
  }

  useEffect(() => { save() }, [flow])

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
  return { flow, commit, undo, redo, canUndo: !!past.length, canRedo: !!future.length, saved, save }
}

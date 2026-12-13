import { useState, useEffect } from 'react'
import { simulate } from '../utils/simulate.js'

const idle = { status: 'idle', steps: [], count: 0 }

export function useSimulation() {
  const [run, setRun] = useState(idle)
  const running = run.status === 'running'

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => {
      const count = run.count + 1
      setRun({ ...run, count, status: count === run.steps.length ? 'done' : 'running' })
    }, 850)
    return () => clearTimeout(timer)
  }, [run, running])

  function start(flow, steps=simulate(flow)) {
    setRun({ steps, count: 0, status: 'running' })
  }
  const completed = run.steps.slice(0, run.count)
  const active = running ? run.steps[run.count] : null
  return {
    start, running, completed, active, status: run.status,
    clear: () => setRun(idle),
    stop: () => setRun({ ...run, status: 'stopped' }),
  }
}

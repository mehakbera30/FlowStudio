import { catalog, isTrigger } from '../data/catalog.js'

export const MAX_NODES = 100
export const MAX_EDGES = 250

// Kahn's algorithm groups steps that can run in the same column.
export function getLayers({ nodes, edges }) {
  const pending = new Map(nodes.map(n => [n.id, 0]))
  for (const e of edges) pending.set(e.target, pending.get(e.target) + 1)
  const layers = []
  while (pending.size) {
    const ready = nodes.filter(n => pending.get(n.id) === 0)
    if (!ready.length) throw new Error('Loops are not supported. Connect to a downstream node.')
    layers.push(ready)
    for (const node of ready) {
      pending.delete(node.id)
      for (const edge of edges) {
        if (edge.source === node.id) pending.set(edge.target, pending.get(edge.target) - 1)
      }
    }
  }
  return layers
}

export function autoLayout(flow) {
  const nodes = getLayers(flow).flatMap((layer, column) =>
    layer.map((node, row) => ({
      ...node,
      position: { x: column * 318, y: (row - (layer.length - 1) / 2) * 332 },
    }))
  )
  return { ...flow, nodes }
}

export function addConnection(flow, { source, target, sourceHandle = 'out' }, id = crypto.randomUUID()) {
  const from = flow.nodes.find(n => n.id === source)
  const to = flow.nodes.find(n => n.id === target)
  if (!from || !to || isTrigger(to.kind)) throw new Error('Choose a logic or action node as the destination.')
  if(['join','compare'].includes(to.kind)&&flow.edges.filter(e=>e.target===target).length>=2)throw Error('This node accepts two sources.')
  if (from.kind === 'export') throw Error('Export is the last step.')
  if (source === target) throw new Error('Choose a different node.')
  const outputs = from.kind === 'condition' ? ['true', 'false'] : ['out']
  if (!outputs.includes(sourceHandle)) throw new Error('Invalid output port.')
  if (flow.edges.some(e => e.source === source && e.target === target && e.sourceHandle === sourceHandle)) {
    throw new Error('These ports are already connected.')
  }
  if (flow.edges.length >= MAX_EDGES) throw new Error('This workflow has reached the connection limit.')
  const result = { ...flow, edges: [...flow.edges, { id, source, target, sourceHandle }] }
  getLayers(result) // A cycle would keep the simulation running indefinitely.
  return result
}

export function removeNode(flow, id) {
  return {
    ...flow,
    nodes: flow.nodes.filter(n => n.id !== id),
    edges: flow.edges.filter(e => e.source !== id && e.target !== id),
  }
}

export function validateConfig(kind, input) {
  const config = {}
  for (const field of [{ key: 'label', label: 'Node name' }, ...catalog[kind].fields]) {
    const value = input?.[field.key]
    if (field.type === 'number') {
      if (!Number.isInteger(value) || value < field.min || value > field.max) {
        throw new Error(field.label + ' must be a whole number from ' + field.min + ' to ' + field.max + '.')
      }
    } else {
      const limit = field.type === 'textarea' ? 1000 : field.key === 'label' ? 50 : 160
      if (typeof value !== 'string' || !value.trim() || value.length > limit) {
        throw new Error(field.label + ' must contain 1–' + limit + ' characters.')
      }
      if (field.options && !field.options.includes(value)) throw new Error('Invalid option for ' + field.label + '.')
      if (field.type === 'email' && !/^[^\s@]+@[^\s@]+$/.test(value)) throw new Error('Enter an email address.')
      if (field.type === 'url' && !/^https?:\/\/\S+$/i.test(value)) throw new Error('Use an HTTP or HTTPS URL.')
      if (field.type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Enter a valid time.')
    }
    config[field.key] = typeof value === 'string' ? value.trim() : value
  }
  if(kind==='condition'&&input.amountField){
    if(typeof input.amountField!=='string'||input.amountField.length>160||!Number.isFinite(input.rate)||input.rate<0||input.rate>100) throw Error('Choose a field and a percentage from 0 to 100.')
    config.amountField=input.amountField
    config.rate=input.rate
  }
  if (kind === 'condition' && input.group) {
    const { mode, rules } = input.group
    if (!['AND','OR'].includes(mode) || !Array.isArray(rules) || !rules.length || rules.length > 50)
      throw Error('Choose AND or OR and 1–50 rules.')
    config.group = { mode, rules:rules.map(({field,op,value})=>{
      if (typeof field !== 'string' || !field.trim() || typeof value !== 'string' ||
        !['≥','>','≤','<','=','≠','contains','starts with','is empty','is filled'].includes(op))
        throw Error('Invalid condition.')
      return {field,op,value}
    }) }
  }
  if (kind === 'export' && input.columns) {
    if (!Array.isArray(input.columns) || !input.columns.length || !input.columns.every(f=>typeof f==='string' && f.trim()))
      throw Error('Pick at least one export column.')
    config.columns = [...new Set(input.columns)]
  }
  return config
}

// Copy only fields we understand. A bad file never replaces the current workflow.
export function parseWorkflow(text) {
  let raw
  try { raw = JSON.parse(text) } catch { throw new Error('This file does not contain valid JSON.') }
  if (!raw || typeof raw.name !== 'string' || !raw.name.trim() || raw.name.length > 64 ||
      !Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) {
    throw new Error('Choose a FlowStudio workflow with a name, nodes and edges.')
  }
  if (raw.nodes.length > MAX_NODES || raw.edges.length > MAX_EDGES) {
    throw new Error('Import up to 100 nodes and 250 connections.')
  }
  const ids = new Set()
  function checkId(id) {
    if (typeof id !== 'string' || !/^[\w-]{1,80}$/.test(id) || ids.has(id)) throw new Error('Missing or duplicate ID.')
    ids.add(id)
    return id
  }
  const nodes = raw.nodes.map(node => {
    const { id, kind, config, position } = node || {}
    const { x, y } = position || {}
    if (typeof kind !== 'string' || !Object.hasOwn(catalog, kind)) throw new Error('Unrecognized node type.')
    if (![x, y].every(v => Number.isFinite(v) && Math.abs(v) < 1000000)) throw new Error('Invalid node coordinates.')
    return { id: checkId(id), kind, position: { x, y }, config: validateConfig(kind, config) }
  })
  let flow = { name: raw.name.trim(), nodes, edges: [] }
  for (const edge of raw.edges) flow = addConnection(flow, edge, checkId(edge?.id))
  return flow
}

export function exportWorkflow(flow) {
  const blob = new Blob([JSON.stringify(flow, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = (flow.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'workflow') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

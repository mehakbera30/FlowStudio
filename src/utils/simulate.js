import { isTrigger, catalog } from '../data/catalog.js'
import { getLayers } from './workflow.js'

function matches(score, operator, value) {
  switch (operator) {
    case '≥': return score >= value
    case '>': return score > value
    case '=': return score === value
    case '<': return score < value
    case '≤': return score <= value
  }
}

function describe(node, score, branch) {
  const c = node.config
  switch (node.kind) {
    case 'webhook': return 'POST ' + c.path + ' · ' + c.event + ' · Score ' + score
    case 'schedule': return catalog.schedule.summary(c) + ' · Score ' + score
    case 'condition': return score + ' ' + c.operator + ' ' + c.threshold + ' → ' + branch
    case 'transform': return 'Adjusted score to ' + score
    case 'delay': return catalog.delay.summary(c) + ' · Fast-forwarded'
    case 'slack': return c.channel + ' · ' + c.message
    case 'email': return c.to + ' · ' + c.subject + ' — ' + c.message
    case 'sheets': return catalog.sheets.summary(c) + ' · Score ' + score
    case 'http': return c.method + ' ' + c.url + ' · 200 OK (sample)'
  }
}

// Pure data in, log entries out. No network requests or real integrations.
export function simulate(flow) {
  if (!flow.nodes.some(n => isTrigger(n.kind))) {
    throw new Error('Add a Webhook or Schedule trigger to start the workflow.')
  }
  const results = new Map()
  const steps = []
  for (const node of getLayers(flow).flat()) {
    const incoming = flow.edges.filter(edge => edge.target === node.id &&
      results.get(edge.source)?.branch === edge.sourceHandle)
    if (!incoming.length && !isTrigger(node.kind)) continue

    // A merge runs once, using the first active input in connection order.
    const c = node.config
    let score = isTrigger(node.kind) ? c.score : results.get(incoming[0].source).score
    let branch = 'out'
    if (node.kind === 'transform') score = Math.max(0, Math.min(100, score + c.amount))
    if (node.kind === 'condition') branch = String(matches(score, c.operator, c.threshold))

    results.set(node.id, { score, branch })
    steps.push({
      id: node.id, name: c.label, kind: node.kind, incoming: incoming.map(e => e.id),
      message: describe(node, score, branch), score, branch,
    })
  }
  return steps
}

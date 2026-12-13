import { test } from 'node:test'
import assert from 'node:assert/strict'
import { templates, emptyWorkflow } from '../src/data/templates.js'
import { makeNode, catalog } from '../src/data/catalog.js'
import { addConnection, autoLayout, parseWorkflow, removeNode, validateConfig } from '../src/utils/workflow.js'
import { displayPosition, savedPosition, findSpace, fitViewport, WIDTH, HEIGHT } from '../src/utils/layout.js'
import { simulate } from '../src/utils/simulate.js'

const lead = templates[0].flow
const roundTrip = flow => parseWorkflow(JSON.stringify(flow))
const kinds = flow => simulate(flow).map(step => step.kind)

test('all templates and an empty canvas survive JSON export and import', () => {
  for (const flow of [emptyWorkflow, ...templates.map(t => t.flow)]) {
    assert.deepEqual(roundTrip(flow), flow)
  }
})

test('all nine node defaults are valid and generate a short description', () => {
  for (const [kind, definition] of Object.entries(catalog)) {
    const node = makeNode(kind, { x: 1, y: 2 })
    assert.deepEqual(validateConfig(kind, node.config), node.config)
    assert.ok(definition.summary(node.config).length > 0)
  }
})

test('score equal to the threshold takes the true branch, and the merge runs once', () => {
  const flow = structuredClone(lead)
  flow.nodes[0].config.score = 70
  assert.deepEqual(kinds(flow), ['webhook', 'condition', 'slack', 'sheets'])
  assert.deepEqual(simulate(flow).at(-1).incoming, ['e3'])
})

test('score below threshold takes the email branch and still reaches Sheets', () => {
  const flow = structuredClone(lead)
  flow.nodes[0].config.score = 50
  assert.deepEqual(kinds(flow), ['webhook', 'condition', 'email', 'sheets'])
  assert.equal(simulate(flow)[1].branch, 'false')
  assert.deepEqual(simulate(flow).at(-1).incoming, ['e4'])
})

test('the simulator respects dependency order when JSON nodes are shuffled', () => {
  assert.deepEqual(kinds({ ...lead, nodes: [...lead.nodes].reverse() }), kinds(lead))
  assert.deepEqual(kinds(templates[1].flow), ['webhook', 'email', 'delay', 'email'])
  assert.deepEqual(kinds(templates[2].flow), ['schedule', 'http', 'sheets', 'slack'])
})

test('a transform modifies the next condition and clamps out-of-range results', () => {
  let flow = structuredClone(lead)
  flow.nodes.push(makeNode('transform', { x: 10, y: 10 }, { amount: -100 }, 'transform'))
  flow.edges[0].target = 'transform'
  flow = addConnection(flow, { source: 'transform', target: 'n1' })
  assert.equal(simulate(flow)[2].score, 0)
  assert.equal(simulate(flow)[2].branch, 'false')
  flow.nodes.at(-1).config.amount = 99
  assert.equal(simulate(flow)[2].score, 100)
})

test('disconnected actions are skipped while missing triggers give useful feedback', () => {
  assert.throws(() => simulate(emptyWorkflow), /trigger/)
  assert.deepEqual(kinds({ ...lead, edges: [] }), ['webhook'])
})

test('removing a node cleans up all its edges without mutating history', () => {
  const changed = removeNode(lead, 'n1')
  assert.equal(changed.nodes.length, 4)
  assert.equal(changed.edges.length, 2)
  assert.equal(lead.edges.length, 5)
  assert.equal(lead.nodes.length, 5)
})

test('connections reject invalid endpoints, loops, repeated edges and bad ports', () => {
  assert.throws(() => addConnection(lead, lead.edges[0]), /already connected/)
  assert.throws(() => addConnection(lead, { source: 'n4', target: 'n1' }), /Loops/)
  assert.throws(() => addConnection(lead, { source: 'n3', target: 'n3' }), /different/)
  assert.throws(() => addConnection(lead, { source: 'n1', target: 'n4' }), /port/)
  for (const target of ['unknown', 'n0']) {
    assert.throws(() => addConnection(lead, { source: 'n4', target }), /destination/)
  }
})

test('malformed JSON, broken references, duplicates and unsupported fields are handled', () => {
  assert.throws(() => parseWorkflow('{'), /valid JSON/)
  assert.throws(() => parseWorkflow('null'), /workflow/)
  const flow = structuredClone(lead)
  flow.extra = 'ignored'
  assert.deepEqual(roundTrip(flow), lead)
  flow.nodes[0].config.score = -10
  assert.throws(() => roundTrip(flow), /whole number/)
  flow.nodes[0].config.score = 25
  flow.edges[0].target = 'absent'
  assert.throws(() => roundTrip(flow), /destination/)
  flow.edges = []
  flow.nodes[0].id = flow.nodes[1].id
  assert.throws(() => roundTrip(flow), /duplicate/)
  flow.nodes[0].kind = '__proto__'
  assert.throws(() => roundTrip(flow), /Unrecognized/)
})

test('auto layout preserves connections and arranges parents before children', () => {
  const arranged = autoLayout(lead)
  assert.deepEqual(arranged.edges, lead.edges)
  const x = id => arranged.nodes.find(n => n.id === id).position.x
  for (const e of arranged.edges) assert.ok(x(e.source) < x(e.target))
})

test('fit view keeps the example cards visible on phone, tablet and laptop', () => {
  for (const [width, height, vertical] of [[390, 740, true], [320, 510, true], [768, 620, false], [1040, 607, false], [1220, 780, false]]) {
    const view = fitViewport(lead.nodes, width, height, vertical)
    for (const node of lead.nodes) {
      const pos = displayPosition(node.position, vertical)
      assert.deepEqual(savedPosition(pos, vertical), node.position)
      assert.ok(pos.x * view.zoom + view.x >= 0)
      assert.ok(pos.y * view.zoom + view.y >= 0)
      assert.ok((pos.x + WIDTH) * view.zoom + view.x < width)
      assert.ok((pos.y + HEIGHT) * view.zoom + view.y < height - 54)
    }
  }
})

test('click-to-add finds space without stacking cards', () => {
  for (const vertical of [true, false]) {
    const position = findSpace(lead.nodes, lead.nodes[0].position, vertical)
    const next = displayPosition(position, vertical)
    for (const node of lead.nodes) {
      const p = displayPosition(node.position, vertical)
      assert.ok(Math.abs(p.x - next.x) > WIDTH || Math.abs(p.y - next.y) > HEIGHT)
    }
  }
})

test('the downloadable example imports and follows the email path', async () => {
  const { readFile } = await import('node:fs/promises')
  const json = await readFile(new URL('../examples/lead-score-50.json', import.meta.url), 'utf8')
  assert.deepEqual(kinds(parseWorkflow(json)), ['webhook', 'condition', 'email', 'sheets'])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { makeNode } from '../src/data/catalog.js'
import { library, searchNodes } from '../src/data/library.js'
import { ordersTemplate } from '../src/data/templates.js'
import { parseWorkflow } from '../src/utils/workflow.js'
import { pipeline } from '../src/utils/pipeline.js'

test('Mathematics has six unique shortcuts and keeps the original Calculate node',()=>{
  assert.equal(searchNodes('maths').length,6)
  assert.equal(searchNodes('calculate')[0].key,'calculate')
  assert.equal(new Set(library.map(i=>i.key)).size,library.length)
})

for (const [query,operation,value] of [
  ['sum','Sum',28200],['count','Count',5],['AVG','Average',5640],
  ['max','Maximum',9100],['min','Minimum',2600],['calculate all','All five',5]
]) {
  test(query+' creates a reusable calculation',()=>{
    const item=searchNodes(query)[0]
    const flow=structuredClone(ordersTemplate.flow)
    flow.nodes[2]=makeNode(item.kind,{x:0,y:0},item.config,'n2')
    const restored=parseWorkflow(JSON.stringify(flow))
    assert.equal(restored.nodes[2].config.operation,operation)
    const output=pipeline(restored).steps.get('n4').input[0]
    assert.equal(operation==='All five'?Object.keys(output).length:output[operation],value)
  })
}

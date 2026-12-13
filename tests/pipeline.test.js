import test from 'node:test'
import assert from 'node:assert/strict'
import { ordersTemplate } from '../src/data/templates.js'
import { pipeline, statistics } from '../src/utils/pipeline.js'
import { parseWorkflow } from '../src/utils/workflow.js'
import { parseData } from '../src/utils/records.js'

const orders = () => structuredClone(ordersTemplate.flow)
const expected = {Sum:28200, Count:5, Average:5640, Maximum:9100, Minimum:2600}

for (const [operation,value] of Object.entries(expected)) {
  test(operation+' sends one result to the export',()=>{
    const flow=orders()
    flow.nodes[2].config.operation=operation
    const result=pipeline(flow)
    assert.deepEqual(result.steps.get('n4').input,[{[operation]:value}])
    assert.deepEqual([...flow.edges.map(e=>result.edges.get(e.id).length)],[8,5,3,1,3])
  })
}

test('Editing a condition recalculates all metrics and explains the rejected rows',()=>{
  const flow=orders()
  flow.nodes[1].config.group.rules[0].value='Pending'
  flow.nodes[2].config.operation='All five'
  const {steps,history}=pipeline(flow)
  assert.deepEqual(steps.get('n4').input,[{Sum:14400,Count:3,Average:4800,Maximum:6500,Minimum:3400}])
  assert.match(history.get(steps.get('n5').input[0]).join(' '),/actual Paid, fail/)
})

test('Count includes all rows while numeric metrics skip unusable cells',()=>{
  const values=['-2.5','₹1,200.50','', 'unknown','0']
  assert.deepEqual(statistics(values.map(x=>({x})),'x'),
    {Count:5,valid:3,Sum:1198,Average:399.333333333333,Maximum:1200.5,Minimum:-2.5})
  assert.equal(statistics([],'x').Average,null)
})

test('Workflow JSON retains settings while the data stays in memory',()=>{
  const flow=orders()
  flow.nodes[0].config.source='local-file'
  flow.nodes[1].config.group.rules.push({field:'Amount',op:'>',value:'5'})
  Object.assign(flow.nodes[4].config,{columns:['Sum'],format:'JSON',filename:'total'})
  const data=parseData('[{"Status":"Paid","Amount":8,"Name":"PrivateName"},{"Status":"Paid","Amount":""},{"Status":"Pending","Amount":7}]','demo.json',true)
  const files=new Map([['local-file',data]])
  const restored=parseWorkflow(JSON.stringify(flow))
  assert.deepEqual(restored.nodes[4].config,flow.nodes[4].config)
  assert.match(pipeline(restored).steps.get('n0').error,/Reconnect/)
  const {steps,history}=pipeline(restored,files)
  assert.equal(steps.get('n1').split.review.length,1)
  assert.match(history.get(data.rows[1]).join(' '),/unknown/)
  assert.equal(steps.get('n4').input[0].Sum,8)
  restored.nodes[1].config.group.mode='OR'
  assert.equal(pipeline(restored,files).steps.get('n4').input[0].Sum,15)
  assert.ok(!JSON.stringify(restored).includes('PrivateName'))
})

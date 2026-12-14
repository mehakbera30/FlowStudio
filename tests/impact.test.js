import test from 'node:test'
import assert from 'node:assert/strict'
import {discountTemplate,templates} from '../src/data/templates.js'
import {pipeline} from '../src/utils/pipeline.js'
import {impact,interpret,reportText} from '../src/utils/impact.js'
import {keyFor,seal,unlock} from '../src/utils/vault.js'
import {prepare} from '../src/utils/prep.js'
import {makeNode} from '../src/data/catalog.js'
import {pythonScript} from '../src/utils/python.js'

const demo=discountTemplate.flow
const draft=structuredClone(demo)
draft.nodes[1].config.group.rules[0].value='3000'
test('threshold preview keeps the committed workflow unchanged',()=>{
  const before=pipeline(demo),after=pipeline(draft)
  const data=impact(before,after,'n1','Amount',10)
  assert.equal(demo.nodes[1].config.group.rules[0].value,'5000')
  assert.deepEqual(data.metrics.slice(0,4).map(m=>[m.a,m.b,m.diff]),[[4,7,3],[0,0,0],[28600,40000,11400],[2860,4000,1140]])
  assert.deepEqual(data.changed.map(r=>r.row.Name),['Rahul','Neha','Diya'])
  assert.match(data.changed[0].before.join(' '),/5000 .*fail/)
  assert.match(data.changed[0].after.join(' '),/3000 .*pass/)
  assert.match(reportText(data),/1,140/)
  assert.equal(impact(after,before,'n1','Amount',10).changed.filter(c=>c.kind==='Removed').length,3)
  assert.equal(impact(before,before,'n1','Amount',10).changed.length,0)
})
test('identical uploads remain separate and unknown values go to review',()=>{
  const f=structuredClone(demo),g=structuredClone(draft)
  f.nodes[0].config.source=g.nodes[0].config.source='x'
  const files=new Map([['x',{name:'demo',fields:['Amount'],rows:[{Amount:'4000'},{Amount:'4000'},{Amount:''}]}]])
  const data=impact(pipeline(f,files),pipeline(g,files),'n1','Amount',10)
  assert.equal(data.changed.length,2)
  assert.equal(data.metrics[1].b,1)
})
test('English helper produces reviewable rules, rejects unavailable fields',()=>{
  const group=interpret('paid orders above 5000 from Delhi',['Amount','Status','City'])
  assert.equal(group.rules.length,3)
  assert.throws(()=>interpret('Status is Paid',['City']))
  assert.equal(interpret('Amount at least 3000',['Amount']).rules[0].op,'≥')
})
test('clean handles duplicate keys and leap dates without changing input',()=>{
  const fields=['ID','Date','Name'],input=[{ID:' 1',Date:'29/02/2024',Name:''},{ID:'1',Date:'bad',Name:'test'}]
  const node=makeNode('clean',{}, {date:'DD/MM/YYYY',dedupe:'Key',fill:'Unknown'})
  const x=prepare({fields,input,node},[{fields}])
  assert.deepEqual(x.rows[0].row,{ID:'1',Name:'Unknown',Date:'2024-02-29'})
  assert.equal(x.issues.length,1)
  assert.equal(input[0].ID,' 1')
})
test('two input templates report unmatched records and flag missing email',()=>{
  const result=pipeline(templates.find(t=>t.flow.name==='Customer lookup').flow)
  assert.equal(result.steps.get('n3').prep.issues.length,2)
  assert.equal(result.steps.get('n4').prep.issues.length,1)
  const compare=pipeline(templates.find(t=>t.flow.name==='Compare months').flow).steps.get('n2')
  assert.deepEqual(compare.rows.map(r=>r.Change).sort(),['Added','Changed','Removed'])
  assert.equal(compare.prep.totals.after-compare.prep.totals.before,2900)
})
test('percentage calculation preserves source records',()=>{
  const flow=structuredClone(demo)
  flow.nodes[2]=makeNode('formula',{}, {column:'Amount',factor:10},'n2')
  assert.equal(pipeline(flow).steps.get('n2').rows[0].Result,720)
})
test('encrypted snapshots reject wrong passwords, wrong account and tampering',async()=>{
  const salt=crypto.getRandomValues(new Uint8Array(16))
  const key=await keyFor('test profile secret',salt)
  const wrong=await keyFor('wrong test password',salt)
  const payload={flow:demo,files:[{x:'test'}]}
  const box=await seal(key,payload,'test@example.com')
  assert.deepEqual(await unlock(key,box,'test@example.com'),payload)
  await assert.rejects(unlock(wrong,box,'test@example.com'))
  await assert.rejects(unlock(key,box,'other@example.com'))
  new Uint8Array(box.cipher)[0]^=1
  await assert.rejects(unlock(key,box,'test@example.com'))
})
test('Python exports settings and asks for fresh CSV input',()=>{
  assert.match(pythonScript(demo),/pd.read_csv/)
  assert.doesNotMatch(pythonScript(demo),/Rahul/)
  assert.throws(()=>pythonScript(templates.find(t=>t.flow.name==='Compare months').flow))
})

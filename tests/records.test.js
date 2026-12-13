import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import excel from 'read-excel-file/node'
import { table, parseData, processRows, example, defaultGroup, splitRows, csv, personalize } from '../src/utils/records.js'
import { templates } from '../src/data/templates.js'

const flow = templates[0].flow
const data = table(example,'demo')
const group = defaultGroup(data.fields,flow.nodes[1])
const orders = parseData(await readFile('examples/orders.csv','utf8'),'orders',false)
const rules = [{field:'Amount',op:'≥',value:'5000'},{field:'Status',op:'=',value:'paid'}]
test('real Excel workbook and CSV load identically',async()=>{
  assert.deepEqual(table(await excel('examples/orders.xlsx'),'orders'),orders)
})
test('AND assigns missing values for review, including equality at 5000',()=>{
  const r = splitRows(orders.rows,{rules,mode:'AND'})
  assert.deepEqual(r.matched.map(v=>v.Order),['A01','A05'])
  assert.deepEqual(r.review.map(v=>v.Order),['A04'])
  assert.equal(r.other.length,2)
})
test('OR accepts either rule including a known true and an unknown',()=>{
  assert.equal(splitRows(orders.rows,{rules,mode:'OR'}).matched.length,5)
})
test('batch routes through active canvas edges, including merge',()=>{
  const result=processRows(flow,data,{n1:group})
  assert.deepEqual(result.counts.map(s=>s.rows.length),[8,8,4,4,8])
  const cut=processRows({...flow,edges:flow.edges.slice(0,4)},data,{n1:group})
  assert.equal(cut.counts.at(-1).rows.length,4)
})
test('JSON fields, comma values, missing fields and structured invalid input',()=>{
  const records=parseData('[{"Amount":"5,200"},{"Name":"Alex"},{"Amount":"NaN"}]','test',true)
  const result=splitRows(records.rows,{rules:rules.slice(0,1),mode:'AND'})
  assert.equal(result.matched.length,1)
  assert.equal(result.review.length,2)
  assert.throws(()=>parseData('{"x":{"y":1}}','x',true))
  assert.throws(()=>parseData('a,a\n1,2','x',false))
})
test('CSV quotes commas and escapes formulas',()=>{
  assert.match(csv(['Name','Code'],[{Name:'R, A',Code:'=SUM(1)'}]),/"R, A","'=SUM/)
})
test('email variables use the selected record',()=>{
  assert.equal(personalize('Hi {{ Name }} from {{City}}',data.rows[0]),'Hi Aditi Sharma from Delhi')
})
test('1000 records route to the correct steps',()=>{
  const bulk={...data,rows:Array.from({length:1000},(_,i)=>({...data.rows[i%8]}))}
  assert.deepEqual(processRows(flow,bulk,{n1:group}).counts.map(s=>s.rows.length),[1000,1000,500,500,1000])
})

test('a merge after parallel transforms keeps one copy per source row',()=>{
  const alternate = structuredClone(flow)
  alternate.nodes[2].kind='transform'
  alternate.nodes[2].config.amount=5
  alternate.edges[2].sourceHandle='true'
  const final=processRows(alternate,data,{n1:group}).counts.at(-1)
  assert.equal(final.rows.length,4)
  assert.equal(final.rows[0].Score,'97')
})

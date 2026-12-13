import test from 'node:test'
import assert from 'node:assert/strict'
import {regression,measure,describe,histogram,groupRows,pivot} from '../src/utils/analytics.js'
import {samples,pipeline} from '../src/utils/pipeline.js'
import {analyticsTemplate} from '../src/data/templates.js'
import {parseWorkflow} from '../src/utils/workflow.js'

const rows=samples.sales.rows
test('sales dashboard and downstream rows survive JSON roundtrip',()=>{
  const flow=parseWorkflow(JSON.stringify(analyticsTemplate.flow))
  const result=pipeline(flow)
  assert.deepEqual(result.steps.get('n2').input,rows)
  assert.equal(measure(rows,'Revenue','Sum'),321857)
  assert.equal(describe(rows,'Profit').n,95)
  assert.equal(describe(rows,'Revenue').outliers[0].Revenue,'16900')
})
test('regional pivot retains original rows and totals',()=>{
  const {cols,grid}=pivot(rows,'Region','Channel','Revenue','Sum')
  assert.equal(cols.length,3)
  const east=grid.find(g=>g.label==='East')
  assert.equal(east.total,93320)
  assert.equal(east.records.length,24)
  assert.equal(east.cells.get('Online').length,8)
})
test('monthly buckets separate invalid dates',()=>{
  assert.equal(groupRows(rows,'Date','Month').length,12)
  assert.equal(groupRows([{x:'2026-02-29'}],'x','Year')[0].label,'(Invalid date)')
})
test('histogram includes maximum exactly once and ignores missing cells',()=>{
  assert.deepEqual(histogram([0,1,2,3,4,''].map(x=>({x})),'x',2).map(b=>b.value),[2,3])
  assert.equal(histogram([{x:5},{x:5}],'x')[0].value,2)
})
test('sample deviation, median and quartiles',()=>{
  const a=describe([{x:1},{x:2},{x:3},{x:''}],'x')
  assert.deepEqual([a.sd,a.median,a.q1,a.q3],[1,2,1.5,2.5])
  assert.equal(describe([],'x').median,null)
})
test('linear regression ignores missing pairs and detects a negative association',()=>{
  const fit=regression([{a:1,b:7},{a:2,b:4},{a:3,b:1},{a:'',b:12}],'a','b')
  assert.deepEqual([fit.n,fit.slope,fit.intercept,fit.r,fit.r2],[3,-3,10,-1,1])
  assert.equal(regression([{a:1,b:1},{a:1,b:2}],'a','b').r,null)
})

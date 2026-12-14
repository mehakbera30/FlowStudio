import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {api} from '../worker/api.js'
import {snapshot,summary,runSummary} from '../src/utils/cloud.js'
import {discountTemplate} from '../src/data/templates.js'
import {pipeline} from '../src/utils/pipeline.js'
import {itemFrom} from '../backend/items.js'

const flow=structuredClone(discountTemplate.flow)
flow.nodes[0].config.source='attached'
const files=new Map([['attached',{name:'private.csv',fields:['Amount','Name'],rows:[{Name:'Sensitive row',Amount:4600}]}]])
test('uploads require a separate opt-in on every snapshot',()=>{
  assert.doesNotMatch(JSON.stringify(snapshot(flow,files)),/Sensitive row|private.csv/)
  const item=snapshot(flow,files,true)
  assert.equal(itemFrom(item).uploads,1)
  assert.throws(()=>itemFrom({...item,includeData:false}))
})
test('run logs and impact summaries omit source records and paths',()=>{
  const run=runSummary(flow,pipeline(flow,files))
  const report=summary('Demo',{old:'a',next:'b',changed:['Sensitive row'],metrics:[{name:'sum',a:1,b:2}]})
  assert.doesNotMatch(JSON.stringify([report,run]),/Sensitive row|private.csv/)
  assert.equal(JSON.parse(itemFrom(report).payload).affected,1)
  assert.equal(JSON.parse(itemFrom(run).payload).steps[0].rows,1)
})
test('private API with SQLite migration enforces identities, origin and ownership',async()=>{
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync('drizzle/0000_workspace.sql','utf8'))
  const DB={prepare(sql){return {bind(...args){
    const s=db.prepare(sql)
    return {run:()=>s.run(...args),first:()=>s.get(...args),all:()=>({results:s.all(...args)})}
  }}}}
  const base='https://example.test'
  async function call(owner,method='GET',path='',body,origin=base){
    const req=new Request(base+'/api/items'+path,{method,headers:{origin,'x-workspace':owner,'oai-authenticated-user-id':owner},body:JSON.stringify(body)})
    const res=await api(req,{DB})
    return {status:res.status,...await res.json()}
  }
  assert.equal((await call('')).status,401)
  assert.equal((await call('me','POST','',{},'https://wrong.test')).status,403)
  const {id}=await call('me','POST','',snapshot(flow,files,true))
  assert.ok(id)
  assert.equal((await call('me')).items[0].uploads,1)
  assert.equal((await call('other')).items.length,0)
  assert.equal((await call('other','GET','/'+id)).status,404)
  await call('other','DELETE','/'+id)
  assert.deepEqual((await call('me','GET','/'+id)).files,[...files])
  await call('me','DELETE','/'+id)
  assert.equal((await call('me')).items.length,0)
  db.close()
})

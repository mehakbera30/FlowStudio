import test from 'node:test'
import assert from 'node:assert/strict'
import {MongoClient} from 'mongodb'
import {randomUUID} from 'node:crypto'
import {createApi} from './app.js'
import {discountTemplate} from '../src/data/templates.js'

test('Express + MongoDB account lifecycle and cloud workspace',{skip:!process.env.TEST_MONGO_URI},async t=>{
  const client=await new MongoClient(process.env.TEST_MONGO_URI).connect()
  const db=client.db('test_'+randomUUID())
  t.after(async()=>{await db.dropDatabase();await client.close()})
  const origin='http://localhost:5173'
  let code
  const app=await createApi({origin,db,secret:randomUUID(),send:async(to,action,url)=>{code=url.split('=').at(-1)}})
  const server=app.listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  t.after(()=>server.close())
  let cookie='',id=''
  async function call(path,body,expected=200,method=body?'POST':'GET'){
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method,
      headers:{origin,'content-type':'application/json','x-flowstudio':'1','x-workspace':id,cookie},
      body:body?JSON.stringify(body):undefined})
    const result=await response.json()
    assert.equal(response.status,expected,result.error)
    if(response.headers.has('set-cookie')){
      assert.match(response.headers.get('set-cookie'),/HttpOnly/)
      cookie=response.headers.get('set-cookie').split(';')[0]
    }
    return result
  }
  const auth={name:'Example',email:'one@example.com',password:randomUUID()}
  await call('items',null,401)
  await call('auth/register',auth)
  await call('auth/login',auth,403)
  await call('auth/confirm',{purpose:'verify',code})
  await call('auth/confirm',{purpose:'verify',code},400)
  id=(await call('auth/login',auth)).user.id
  const original=cookie
  const item=await call('items',{kind:'workflow',name:'Demo',flow:discountTemplate.flow})
  assert.equal((await call('items')).items.length,1)
  assert.equal((await call('items/'+item.id)).flow.name,'Discount impact')
  await call('auth/request',{email:auth.email,purpose:'reset'})
  const password=randomUUID()
  await call('auth/confirm',{purpose:'reset',code,password})
  await call('items',null,401)
  await call('auth/login',auth,401)
  await call('auth/login',{...auth,password})
  assert.notEqual(cookie,original)
  await call('auth/logout',{})
  const other={...auth,email:'two@example.com'}
  await call('auth/register',other)
  await call('auth/confirm',{purpose:'verify',code})
  id=(await call('auth/login',other)).user.id
  assert.equal((await call('items')).items.length,0)
  await call('items/'+item.id,null,404)
  await call('items/'+item.id,null,200,'DELETE')
  id=(await call('auth/login',{...auth,password})).user.id
  assert.equal((await call('items')).items.length,1)
  await call('items/'+item.id,null,200,'DELETE')
  assert.equal((await call('items')).items.length,0)
})

import {parseWorkflow} from '../src/utils/workflow.js'

export const maxSize=1500000
export const problem=(message,status=400)=>Object.assign(new Error(message),{status})
const label=(value,max=100)=>{
  if(typeof value!=='string'||!value.trim()||value.length>max)throw problem('Invalid text field.')
  return value.trim()
}
const count=n=>{
  if(!Number.isFinite(n)||n<0||n>10000000)throw problem('Invalid count.')
  return n
}
export function itemFrom(body){
  if(!body||!['workflow','report','run'].includes(body.kind)) throw problem('Unknown item type.')
  const {kind}=body
  let payload
  let uploads=0
  if(kind==='workflow'){
    const flow=parseWorkflow(JSON.stringify(body.flow))
    const files=[]
    if(body.files?.length){
      if(body.includeData!==true||!Array.isArray(body.files))throw problem('Choose whether to include uploads.')
      for(const [source,file] of body.files){
        if(!flow.nodes.some(n=>n.kind==='input'&&n.config.source===source))throw problem('Unknown file.')
        if(!Array.isArray(file.fields)||!file.fields.length||file.fields.length>100||!Array.isArray(file.rows)||file.rows.length>10000)
          throw problem('Invalid table.')
        const fields=file.fields.map(f=>label(f,300))
        const rows=file.rows.map(row=>Object.fromEntries(fields.map(f=>{
          const value=Object.hasOwn(row,f)?row[f]:''
          if(value!=null&&!['string','number','boolean'].includes(typeof value))throw problem('Invalid cell.')
          return [f,value]
        })))
        files.push([source,{fields,rows,name:label(file.name,260)}])
      }
    }
    uploads=files.length
    payload={flow,files}
  }else if(kind==='run'){
    payload={steps:body.steps.map(s=>({label:label(s.label),rows:count(s.rows)}))}
  }else{
    payload={old:label(body.old,8000),next:label(body.next,8000),affected:count(body.affected),
      metrics:body.metrics.map(m=>{
        if(!Number.isFinite(m.a)||!Number.isFinite(m.b))throw problem('Invalid metric.')
        return {name:label(m.name,400),a:m.a,b:m.b}
      })}
  }
  const encoded=JSON.stringify(payload)
  if(new TextEncoder().encode(encoded).length>maxSize)throw problem('Snapshot exceeds 1.5 MB. Save without files.',413)
  return {id:crypto.randomUUID(),name:label(body.name),kind,created:Date.now(),uploads,payload:encoded}
}

// Immutable snapshots avoid overwriting another device's edits.
export async function items(store,owner,method,id,body) {
  if(!owner)throw problem('Sign in again.',401)
  if(id&&!/^[a-f0-9-]{36}$/.test(id))throw problem('Invalid item ID.')
  if(method==='GET'&&!id)return {items:await store.list(owner)}
  if(method==='POST'&&!id){
    let item
    try{item=itemFrom(body)}catch(e){throw problem(e.message||'Invalid snapshot.',e.status||400)}
    await store.add(owner,item)
    return {id:item.id}
  }
  if(method==='GET'&&id){
    const item=await store.read(owner,id)
    if(!item)throw problem('Item unavailable.',404)
    return {kind:item.kind,...JSON.parse(item.payload)}
  }
  if(method==='DELETE'&&id){await store.remove(owner,id);return {ok:true}}
  throw problem('Unsupported operation.',405)
}

export function d1(db){
  return {
    async list(owner){
      return (await db.prepare('SELECT id,name,kind,created,uploads FROM workspace_items WHERE owner=? ORDER BY created DESC LIMIT 1000').bind(owner).all()).results
    },
    add:(owner,r)=>db.prepare('INSERT INTO workspace_items(owner,id,name,kind,created,uploads,payload) VALUES (?,?,?,?,?,?,?)').bind(owner,r.id,r.name,r.kind,r.created,r.uploads,r.payload).run(),
    read:(owner,id)=>db.prepare('SELECT kind,payload FROM workspace_items WHERE owner=? AND id=?').bind(owner,id).first(),
    remove:(owner,id)=>db.prepare('DELETE FROM workspace_items WHERE owner=? AND id=?').bind(owner,id).run()
  }
}
export function mongoStore(records){
  return {
    list:owner=>records.find({owner},{projection:{owner:0,payload:0,_id:0}}).sort({created:-1}).limit(1000).toArray(),
    add:(owner,item)=>records.insertOne({...item,owner}),
    read:(owner,id)=>records.findOne({owner,id}),
    remove:(owner,id)=>records.deleteOne({owner,id})
  }
}

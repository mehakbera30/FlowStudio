// A profile is a local encrypted document. No passwords or keys are persisted.
const bytes=new TextEncoder()
export async function keyFor(password,salt) {
  const raw=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(key,data,email) {
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes.encode(email)},key,bytes.encode(JSON.stringify(data)))
  return {iv,cipher}
}
export async function unlock(key,{iv,cipher},email) {
  const result=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:bytes.encode(email)},key,cipher)
  return JSON.parse(new TextDecoder().decode(result))
}
function storage(action,email,value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('flowstudio-local',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('profiles')
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      const tx=db.transaction('profiles',action==='get'?'readonly':'readwrite')
      const store=tx.objectStore('profiles')
      const task=action==='get'?store.get(email):store[action](value,email)
      tx.oncomplete=()=>{db.close();resolve(task.result)}
      tx.onabort=()=>{db.close();reject(tx.error)}
    }
  })
}
export async function login(email,password,name) {
  email=email.trim().toLowerCase()
  if(!crypto.subtle||!window.indexedDB) throw Error('Local profiles require HTTPS or localhost and browser storage.')
  const existing=await storage('get',email)
  if(name && existing) throw Error('This browser already has a profile for that email. Sign in instead.')
  const salt=existing?.salt||crypto.getRandomValues(new Uint8Array(16))
  const key=await keyFor(password,salt)
  let data
  if(name) {
    data={name,files:[],remember:false}
    await storage('add',email,{salt,...await seal(key,data,email)})
  } else {
    try {data=await unlock(key,existing,email)}
    catch {throw Error('Email or password did not match a profile in this browser.')}
  }
  let pending=Promise.resolve()
  return {...data,email,files:new Map(data.files),save(flow,files,remember){
    const used=new Set(flow.nodes.filter(n=>n.kind==='input').map(n=>n.config.source))
    const snapshot={name:data.name,flow,remember,files:remember?[...files].filter(([k])=>used.has(k)):[]}
    pending=pending.catch(()=>{}).then(async()=>storage('put',email,{salt,...await seal(key,snapshot,email)}))
    return pending
  },flush:()=>pending}
}

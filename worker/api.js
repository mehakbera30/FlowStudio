import {items,d1,maxSize,problem} from '../backend/items.js'

const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
export async function api(req,env){
  const url=new URL(req.url)
  const owner=req.headers.get('oai-authenticated-user-id')
  if(!owner)return json({error:'Open the private site and sign in.'},401)
  if(url.pathname==='/api/me'&&req.method==='GET'){
    const email=req.headers.get('oai-authenticated-user-email')||''
    return json({mode:'private',user:{id:owner,email,name:email.split('@')[0]||'Site owner'}})
  }
  const match=url.pathname.match(/^\/api\/items(?:\/([^/]+))?$/)
  if(!match)return json({error:'Unknown endpoint.'},404)
  if(req.headers.get('x-workspace')!==owner|| (req.method!=='GET'&&req.headers.get('origin')!==url.origin))return json({error:'Reopen your workspace.'},403)
  try{
    let data
    if(req.method==='POST'){
      const raw=await req.arrayBuffer()
      if(raw.byteLength>maxSize)throw problem('Snapshot exceeds 1.5 MB. Save without files.',413)
      data=JSON.parse(new TextDecoder().decode(raw))
    }
    return json(await items(d1(env.DB),owner,req.method,match[1],data))
  }catch(e){return json({error:e.status?e.message:'Storage unavailable.'},e.status||500)}
}

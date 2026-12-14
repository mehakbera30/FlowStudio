export async function request(path,method='GET',body,owner){
  const response=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',
    headers:{'X-FlowStudio':'1',...(owner?{'X-Workspace':owner}:{}),...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined})
  const result=await response.json().catch(()=>{throw Error('The API is unavailable. Start the backend or choose a local profile.')})
  if(!response.ok)throw Error(result.error||'Could not complete request.')
  return result
}

export function snapshot(flow,files,includeData=false){
  const sources=new Set(flow.nodes.filter(n=>n.kind==='input').map(n=>n.config.source))
  return {kind:'workflow',name:flow.name,flow,includeData,
    files:includeData?[...files].filter(([id])=>sources.has(id)):[]}
}
export function summary(name,data){
  return {kind:'report',name,old:data.old,next:data.next,affected:data.changed.length,metrics:data.metrics.map(({name,a,b})=>({name,a,b}))}
}
export function runSummary(flow,report){
  return {kind:'run',name:flow.name,steps:[...report.steps.values()].map(s=>({label:s.node.config.label,rows:s.input.length}))}
}
export function cloudSession(user,mode){
  return {...user,cloud:true,mode,files:new Map(),items:(method='GET',id='',data)=>request('items'+(id?'/'+id:''),method,data,user.id)}
}

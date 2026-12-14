import {build} from 'esbuild'
import {existsSync,readFileSync,readdirSync,mkdirSync,copyFileSync} from 'node:fs'
import {extname} from 'node:path'
const files={}
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff'}
for(const file of readdirSync('dist',{recursive:true})){
  if(types[extname(file)])files['/'+file]=[types[extname(file)],readFileSync('dist/'+file).toString('base64')]
}
mkdirSync('dist/.openai',{recursive:true})
if(existsSync('.openai/hosting.json'))copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
await build({stdin:{contents:`
import {api} from './worker/api.js'
const assets=${JSON.stringify(files)}
export default {async fetch(request,env){
  const path=new URL(request.url).pathname
  if(path.startsWith('/api/'))return api(request,env)
  const asset=assets[path==='/'?'/index.html':path]
  if(!asset)return new Response('Not found',{status:404})
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0)),{
    headers:{'Content-Type':asset[0],'Cache-Control':path.startsWith('/assets/')?'private,max-age=86400':'private,no-cache','X-Content-Type-Options':'nosniff'}
  })
}}`,resolveDir:process.cwd()},bundle:true,platform:'browser',format:'esm',outfile:'dist/server/index.js'})

import express from 'express'
import {rateLimit} from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {items,mongoStore,maxSize,problem} from './items.js'

const digest=s=>createHash('sha256').update(s).digest('hex')
const validPassword=s=>typeof s==='string'&&s.length>=12&&Buffer.byteLength(s)<=72
const identity=u=>({id:u.uid,name:u.name,email:u.email})
const emailOf=value=>{
  if(typeof value!=='string'||value.length>250||!/^\S+@[^@\s]+\.[^@\s]+$/.test(value.trim()))throw problem('Enter a valid email.')
  return value.trim().toLowerCase()
}
const dummyHash=await bcrypt.hash(randomUUID(),12)

export async function createApi({db,origin,secret,send,production=false}){
  if(!secret||secret.length<32)throw Error('Set a random JWT_SECRET of at least 32 characters.')
  if(!origin||new URL(origin).origin!==origin||(production&&!origin.startsWith('https://')))throw Error('Configure WEB_ORIGIN without a trailing slash.')
  const users=db.collection('users'), documents=db.collection('workspace_items')
  await users.createIndex({email:1},{unique:true})
  await users.createIndex({uid:1},{unique:true})
  await documents.createIndex({owner:1,id:1},{unique:true})
  await documents.createIndex({owner:1,created:-1})
  const store=mongoStore(documents)
  const app=express()
  app.disable('x-powered-by')
  const cookie={httpOnly:true,secure:production,sameSite:'lax',path:'/api'}
  app.use('/api',(req,res,next)=>{
    res.set('Cache-Control','private, no-store')
    if(req.method!=='GET'&&(req.headers.origin!==origin||req.get('X-FlowStudio')!=='1'))return res.status(403).json({error:'Check WEB_ORIGIN.'})
    next()
  },express.json({limit:maxSize}))
  app.get('/api/health',async(req,res)=>{await db.command({ping:1});res.json({ok:true})})
  app.use('/api/auth',rateLimit({windowMs:15*60*1000,limit:35,standardHeaders:true,legacyHeaders:false,
    message:{error:'Too many attempts. Try again later.'}}))
  async function current(req){
    const token=req.headers.cookie?.match(/(?:^|;\s*)flow_session=([^;]+)/)?.[1]
    if(!token)return null
    let claims
    try{claims=jwt.verify(token,secret,{algorithms:['HS256'],issuer:'flowstudio'})}catch{return null}
    return users.findOne({uid:claims.sub,version:claims.version,verified:true})
  }
  app.get('/api/me',async(req,res)=>{
    const user=await current(req)
    res.json({mode:'mongo',user:user?identity(user):null})
  })
  async function mail(user,purpose){
    const code=randomBytes(24).toString('hex')
    await users.updateOne({uid:user.uid},{$set:{purpose,challenge:digest(code),until:new Date(Date.now()+1800000)}})
    await send(user.email,purpose,origin+'/#'+purpose+'='+code)
  }
  app.post('/api/auth/register',async(req,res)=>{
    const {name,password}=req.body
    const email=emailOf(req.body.email)
    if(typeof name!=='string'||!name.trim()||name.length>60||!validPassword(password))throw problem('Enter a name and a password of 12 characters to 72 bytes.')
    const user={email,uid:randomUUID(),name:name.trim(),hash:await bcrypt.hash(password,12),verified:false,version:0}
    try{await users.insertOne(user)}catch(e){if(e.code!==11000)throw e;return res.json({message:'If eligible, check your email. Existing users can sign in or request a new link.'})}
    await mail(user,'verify')
    res.json({message:'Check your email for the verification link.'})
  })
  app.post('/api/auth/request',async(req,res)=>{
    const purpose=req.body.purpose==='verify'?'verify':'reset'
    const user=await users.findOne({email:emailOf(req.body.email),verified:purpose==='reset'})
    if(user)await mail(user,purpose)
    res.json({message:'If eligible, a link will arrive by email. It expires in 30 minutes.'})
  })
  app.post('/api/auth/confirm',async(req,res)=>{
    const {purpose,code,password}=req.body
    if(!['verify','reset'].includes(purpose)||typeof code!=='string'||!/^[a-f0-9]{48}$/.test(code))throw problem('Invalid link.')
    const patch={verified:true}
    if(purpose==='reset'){
      if(!validPassword(password))throw problem('Choose a password with 12 characters to 72 bytes.')
      patch.hash=await bcrypt.hash(password,12)
    }
    const result=await users.updateOne({purpose,challenge:digest(code),until:{$gt:new Date()}},
      {$set:patch,$unset:{challenge:'',purpose:'',until:''},$inc:{version:1}})
    if(!result.matchedCount)throw problem('Link expired or already used.')
    res.json({message:purpose==='reset'?'Password updated. Sign in again.':'Email verified. You can sign in.'})
  })
  app.post('/api/auth/login',async(req,res)=>{
    const user=await users.findOne({email:emailOf(req.body.email)})
    const password=req.body.password
    if(!validPassword(password)||!await bcrypt.compare(password,user?.hash||dummyHash)||!user)throw problem('Incorrect email or password.',401)
    if(!user.verified)throw problem('Verify your email first. You can request another link.',403)
    const token=jwt.sign({version:user.version},secret,{subject:user.uid,issuer:'flowstudio',expiresIn:'8h',algorithm:'HS256'})
    res.cookie('flow_session',token,{...cookie,maxAge:28800000}).json({user:identity(user)})
  })
  app.post('/api/auth/logout',(req,res)=>res.clearCookie('flow_session',cookie).json({ok:true}))
  app.all(['/api/items','/api/items/:id'],async(req,res)=>{
    const user=await current(req)
    if(!user||req.get('x-workspace')!==user.uid)throw problem('Session changed. Sign in again.',401)
    res.json(await items(store,user.uid,req.method,req.params.id,req.body))
  })
  app.use((err,req,res,next)=>{
    const status=err.status||500
    res.status(status).json({error:status===413?'Snapshot exceeds 1.5 MB. Save without files.':status>=500?'Server unavailable. Check database and email settings.':err.message})
  })
  return app
}

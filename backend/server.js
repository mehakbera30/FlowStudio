import {MongoClient} from 'mongodb'
import nodemailer from 'nodemailer'
import {createApi} from './app.js'
const {MONGO_URI,JWT_SECRET,WEB_ORIGIN,SMTP_URL,MAIL_FROM,PORT=4000,NODE_ENV}=process.env
const production=NODE_ENV==='production'
if(!MONGO_URI)throw Error('Set MONGO_URI in backend/.env.')
if(production&&(!SMTP_URL||!MAIL_FROM))throw Error('Production requires SMTP_URL and MAIL_FROM.')
const client=await new MongoClient(MONGO_URI).connect()
const transport=SMTP_URL?nodemailer.createTransport(SMTP_URL):null
async function send(to,purpose,url){
  if(!transport){console.log('Local development only. Open this link:',url);return}
  const subject=purpose==='verify'?'Verify your FlowStudio account':'Reset your FlowStudio password'
  await transport.sendMail({to,from:MAIL_FROM,subject,text:subject+' within 30 minutes.\n'+url+'\nIgnore this message if you did not request it.'})
}
const app=await createApi({db:client.db(),secret:JWT_SECRET,origin:WEB_ORIGIN,production,send})
app.listen(Number(PORT),production?'0.0.0.0':'127.0.0.1',()=>console.log('FlowStudio API listening on port',PORT))

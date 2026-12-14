import {cloudSession,request} from '../utils/cloud'
import {useState,useEffect} from 'react'
import {Eye,EyeOff,ArrowRight,LockKeyhole,GitBranch,Database,Percent,ShieldCheck} from 'lucide-react'
import { lazy, Suspense } from 'react'
const WorkflowEditor = lazy(() => import('./WorkflowEditor'))
import {login} from '../utils/vault'
import './access.css'

export default function Access(){
  const [session,enter]=useState(null)
  const [register,mode]=useState(false)
  const [busy,wait]=useState(false)
  const [error,warn]=useState('')
  const [show,reveal]=useState(false)
  const [service,status]=useState(null)
  const [local,device]=useState(false)
  const [action,choose]=useState('')
  const [message,info]=useState('')
  const [token,setToken]=useState('')
  useEffect(()=>{
    request('me').then(data=>{
      status(data)
      const link=location.hash.match(/^#(verify|reset)=([a-f0-9]{48})$/)
      if(link&&data.mode==='mongo'){
        choose(link[1]);setToken(link[2]);history.replaceState(null,'',location.pathname)
      }
    }).catch(()=>{status({mode:'offline'});device(true)})
  },[])
  function changeMode(next){setToken('');device(next);switchMode(false);choose('');warn('');info('')}
  const mongo=!local&&service?.mode==='mongo'
  const cloud=!local&&service?.user&&!action
  function switchMode(next){info('');mode(next);warn('');reveal(false)}
  async function submit(event){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    const password=data.get('password'), name=data.get('name')?.trim()
    if(!action&&register&&!name)return warn('Enter your name.')
    if((register||action==='reset')&&password!==data.get('repeat'))return warn('The passwords do not match.')
    wait(true);warn('')
    try{
      if(cloud||!service)return
      if(!mongo)return enter(await login(data.get('email'),password,name))
      const email=data.get('email')
      const route=action?token?'confirm':'request':register?'register':'login'
      const result=await request('auth/'+route,'POST',{email,password,name,code:token,purpose:action==='resend'?'verify':action==='forgot'?'reset':action})
      if(result.user){
        status({mode:'mongo',user:result.user})
        enter(cloudSession(result.user,'mongo'))
      }else{
        event.target.reset()
        switchMode(false);choose('');setToken('');info(result.message)
      }
    }
    catch(e){warn(e.name==='Error'?e.message:'Could not open local storage. Check browser permissions or try the demo.')}
    finally{wait(false)}
  }
  if(session)return <Suspense fallback={<div role="status" style={{padding:32}}>Opening workflow editor…</div>}><WorkflowEditor session={session} logout={()=>{
    if(session.mode==='private'){location.assign('/signout-with-chatgpt?return_to=/');return}
    if(session.mode==='mongo')status({mode:'mongo'})
    enter(null);switchMode(false)
  }}/></Suspense>
  return <div className="access">
    <section className="intro">
      <div className="wordmark"><img src="/flow.svg" alt="" width="36"/>FlowStudio</div>
      <div className="pitch">
        <small>IMPACT PREVIEW</small>
        <h1>Change a rule.<br/><em>See who it affects.</em></h1>
        <p>Explore the orders, people and costs behind a change before you apply it.</p>
        <div className="illustration">
          <div className="sample-rule"><GitBranch/>Discount eligibility <span>Amount &gt; ₹3,000</span></div>
          <div className="branches"/>
          <div className="sample-output"><div><Database/>Eligible orders<strong>4 → 7</strong></div>
          <div><Percent/>Extra discount<strong>+₹1,140</strong></div></div>
          <p>Sample orders · 10% discount · previous threshold ₹5,000</p>
        </div>
      </div>
      <div className="access-note"><ShieldCheck size={18}/> Local processing · optional cloud storage</div>
    </section>
    <section className="entry">
      <form key={String(register)+action+local} onSubmit={submit}>
        {!service?<p>Opening FlowStudio…</p>:cloud?<div className="private-entry">
          <h2>Welcome, {service.user.name}</h2>
          <p>{service.user.email}</p>
          <p>Open saved workflows, compare run history and keep impact summaries across devices. Uploaded files stay local unless you include them in a saved copy.</p>
          <button type="button" className="button primary" onClick={()=>enter(cloudSession(service.user,service.mode))}>Open cloud workspace <ArrowRight size={17}/></button>
        </div>:action?<><h2>{{reset:'Choose a new password',verify:'Confirm your email',forgot:'Reset password',resend:'Resend verification'}[action]}</h2>
          {!token&&<label className="field">Email<input type="email" required name="email"/></label>}
          {action==='reset'&&<>{['password','repeat'].map(n=><label className="field" key={n}>{n==='password'?'New password':'Confirm password'}<input type="password" name={n} autoComplete="new-password" minLength={12} required/></label>)}</>}
          <button disabled={busy} className="button primary">{action==='reset'?'Update password':action==='verify'?'Verify email':'Send link'}</button>
          <button type="button" className="link" onClick={()=>{setToken('');changeMode(false)}}>Back to sign in</button>
        </>:<>

        <div className="auth-switch">{['Sign in','Register'].map((label,i)=><button disabled={busy} key={label} type="button" aria-pressed={register===!!i} onClick={()=>switchMode(!!i)}>{label}</button>)}</div>
        <h2>{register?'Create your workspace':'Welcome back'}</h2>
        <p>{mongo?'Use your cloud account to access saved workflows.':register?'Create a local profile on this device.':'Sign in to a profile saved on this device.'}</p>
        {register&&<label className="field">Full name<input required maxLength={60} name="name" autoComplete="name" placeholder="Your name"/></label>}
        <label className="field">Email<input required type="email" name="email" autoComplete="username" maxLength={250} placeholder="you@example.com"/></label>
        <label className="field">Password<span className="secret"><input required minLength={12} type={show?'text':'password'} name="password" autoComplete={register?'new-password':'current-password'} placeholder="At least 12 characters"/>
          <button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>reveal(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
        {register&&<label className="field">Confirm password<input required name="repeat" type={show?'text':'password'} autoComplete="new-password"/></label>}

        <button disabled={busy} className="button primary">{busy?'Please wait…':register?mongo?'Register':'Create local account':'Sign in'}<ArrowRight size={17}/></button>
        {mongo&&!register&&<div className="account-options">
          <button type="button" className="link" onClick={()=>{warn('');choose('forgot')}}>Forgot password?</button>
          <button type="button" className="link" onClick={()=>{warn('');choose('resend')}}>Resend verification</button></div>}
        </>}
        {service?.mode==='offline'&&<p>Cloud API offline. You can use a local profile or guest mode.</p>}
        {error&&<p className="danger" role="alert">{error}</p>}
        {message&&<p role="status">{message}</p>}
        {service&&service.mode!=='offline'&&<button type="button" className="link" disabled={busy} onClick={()=>changeMode(!local)}>{local?'Use cloud workspace':'Local sign in / register'}</button>}
        <button type="button" className="button" disabled={busy} onClick={()=>enter({guest:true,name:'Guest',files:new Map()})}>Try the demo as guest</button>
        <div className="access-note"><LockKeyhole size={18}/><span>{local?'Local profiles stay in this browser. No cloud sync or password recovery.':service?.mode==='private'?'Private access through ChatGPT. Only the site owner can enter.':'Cloud accounts save workflow settings on the server. Guest mode stays local.'}</span></div>
      </form>
    </section>
  </div>
}

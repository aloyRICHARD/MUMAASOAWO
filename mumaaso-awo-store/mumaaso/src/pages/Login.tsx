import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/Auth'
export default function Login(){
 const {user,enabled,signIn,signUp}=useAuth(); const go=useNavigate()
 const [mode,setMode]=useState<'in'|'up'>('in'); const [f,setF]=useState({name:'',email:'',pw:'',pw2:''})
 const [err,setErr]=useState<Record<string,string>>({}); const [busy,setBusy]=useState(false); const [sent,setSent]=useState(false)
 if(user)return <Navigate to="/account" replace/>
 if(!enabled)return <div className="max-w-md mx-auto py-16 px-4 text-center"><h1 className="text-3xl">Accounts are not available yet</h1><p className="text-muted mt-2">You can still shop and check out as a guest.</p></div>
 const set=(k:string)=>(e:{target:{value:string}})=>setF({...f,[k]:e.target.value})
 const submit=async(ev:React.FormEvent)=>{ev.preventDefault();const x:Record<string,string>={}
  if(mode==='up'&&f.name.trim().length<2)x.name='Enter your name.'
  if(!/^\S+@\S+\.\S+$/.test(f.email))x.email='Enter a valid email.'
  if(f.pw.length<8)x.pw='Use at least 8 characters.'
  if(mode==='up'&&f.pw!==f.pw2)x.pw2='Passwords do not match.'
  setErr(x);if(Object.keys(x).length)return
  setBusy(true);const m=mode==='in'?await signIn(f.email,f.pw):await signUp(f.name.trim(),f.email,f.pw);setBusy(false)
  if(m){setErr({form:m});return}
  if(mode==='in')go('/account');else setSent(true)}
 if(sent)return <div className="max-w-md mx-auto py-16 px-4 text-center"><h1 className="text-3xl">Check your email</h1><p className="text-muted mt-2">We sent a confirmation link to {f.email}. Open it, then sign in.</p><button className="btn mt-6" onClick={()=>{setSent(false);setMode('in')}}>Go to sign in</button></div>
 const fld=(k:'name'|'email'|'pw'|'pw2',l:string,t='text',ac='')=><label className="block text-sm">{l}<input className="input mt-1" type={t} autoComplete={ac} value={f[k]} onChange={set(k)} aria-invalid={!!err[k]}/>{err[k]&&<span className="err block" role="alert">{err[k]}</span>}</label>
 return(<div className="max-w-md mx-auto px-4 py-10"><h1 className="text-3xl">{mode==='in'?'Sign in':'Create account'}</h1>
 <form onSubmit={submit} className="space-y-4 mt-6" noValidate>
  {mode==='up'&&fld('name','Full name','text','name')}{fld('email','Email','email','email')}{fld('pw','Password','password',mode==='in'?'current-password':'new-password')}{mode==='up'&&fld('pw2','Confirm password','password','new-password')}
  {err.form&&<p className="err" role="alert">{err.form}</p>}
  <button className="btn w-full" disabled={busy}>{busy?'Please wait...':mode==='in'?'Sign in':'Create account'}</button></form>
 <p className="text-sm mt-5 text-center">{mode==='in'?'New here?':'Already have an account?'} <button className="underline" onClick={()=>{setMode(mode==='in'?'up':'in');setErr({})}}>{mode==='in'?'Create an account':'Sign in'}</button></p>
 <p className="text-xs text-muted mt-4 text-center">Guests can still check out without an account.</p></div>)}

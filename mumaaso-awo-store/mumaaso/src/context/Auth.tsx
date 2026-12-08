import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
interface A{user:User|null;ready:boolean;enabled:boolean;signIn:(e:string,p:string)=>Promise<string|null>;signUp:(n:string,e:string,p:string)=>Promise<string|null>;signOut:()=>Promise<void>}
const C=createContext<A>(null!)
export const useAuth=()=>useContext(C)
const msg=(m:string)=>/invalid login/i.test(m)?'Wrong email or password.':/already registered/i.test(m)?'That email already has an account. Sign in instead.':/email not confirmed/i.test(m)?'Confirm your email first: check your inbox.':/rate limit/i.test(m)?'Too many attempts. Wait a few minutes.':'Something went wrong. Please try again.'
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null); const [ready,setReady]=useState(!supabase)
 useEffect(()=>{if(!supabase)return
  supabase.auth.getSession().then(({data})=>{setUser(data.session?.user??null);setReady(true)})
  const {data:s}=supabase.auth.onAuthStateChange((_e,ses)=>setUser(ses?.user??null));return()=>s.subscription.unsubscribe()},[])
 const v:A={user,ready,enabled:!!supabase,
  signIn:async(e,p)=>{const {error}=await supabase!.auth.signInWithPassword({email:e,password:p});return error?msg(error.message):null},
  signUp:async(n,e,p)=>{const {error}=await supabase!.auth.signUp({email:e,password:p,options:{data:{full_name:n},emailRedirectTo:location.origin+'/account'}});return error?msg(error.message):null},
  signOut:async()=>{await supabase?.auth.signOut()}}
 return <C.Provider value={v}>{children}</C.Provider>}

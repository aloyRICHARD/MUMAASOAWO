import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useStore } from '../context/Store'
import { useAuth } from '../context/Auth'
import { supabase } from '../lib/supabase'
import { ugx } from '../utils/format'
interface Row{id:string;status:string;total:number;created_at:string}
export default function Account(){
 const {orders,wish}=useStore(); const {user,ready,enabled,signOut}=useAuth(); const [rows,setRows]=useState<Row[]|null>(null)
 useEffect(()=>{if(!user||!supabase)return;supabase.from('orders').select('id,status,total,created_at').order('created_at',{ascending:false}).then(({data})=>setRows((data as Row[])||[]))},[user])
 if(enabled&&!ready)return <p className="p-10 text-center">Loading...</p>
 if(enabled&&!user)return <Navigate to="/login" replace/>
 const label=(s:string)=>s==='paid_simulated'?'Test payment':s==='pending_payment'?'Awaiting payment':s[0].toUpperCase()+s.slice(1)
 return(<div className="max-w-3xl mx-auto px-4 pt-6"><div className="flex justify-between items-start gap-4"><div><h1 className="text-3xl">My account</h1>
  {user&&<p className="text-muted mt-1">{(user.user_metadata?.full_name as string)||'Customer'} · {user.email}</p>}</div>
  {user&&<button className="btn-ghost py-2" onClick={signOut}>Sign out</button>}</div>
 <div className="flex gap-3 mt-4"><Link to="/wishlist" className="btn-ghost">Wishlist ({wish.length})</Link></div><h2 className="text-xl mt-8 mb-3">Orders</h2>
 {rows?(rows.length?rows.map(o=><Link key={o.id} to={'/order/'+o.id} className="flex justify-between border-b border-ink/10 py-4 text-sm"><span><b>{o.id}</b><br/><span className="text-muted">{new Date(o.created_at).toLocaleDateString('en-UG',{dateStyle:'medium'})} · {label(o.status)}</span></span><span>{ugx(o.total)}</span></Link>):<p className="text-muted">No orders on this account yet.</p>)
 :orders.length?orders.map(o=><Link key={o.id} to={'/order/'+o.id} className="flex justify-between border-b border-ink/10 py-4 text-sm"><span><b>{o.id}</b><br/><span className="text-muted">{new Date(o.date).toLocaleDateString('en-UG',{dateStyle:'medium'})}{o.simulated&&' · simulated'}</span></span><span>{ugx(o.total)}</span></Link>):<p className="text-muted">No orders yet.</p>}</div>)}

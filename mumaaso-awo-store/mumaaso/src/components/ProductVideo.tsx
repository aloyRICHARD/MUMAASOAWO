import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play } from 'lucide-react'
interface Props{base:string;landscape?:boolean;title:string;text:string;alt:string;links:{to:string;label:string}[]}
/** Lazy video shown under its product row. Loads on scroll, plays muted in view, pauses out of view. */
export default function ProductVideo({base,landscape,title,text,alt,links}:Props){
 const v=useRef<HTMLVideoElement>(null)
 const reduce=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 const [playing,setPlaying]=useState(!reduce)
 useEffect(()=>{const el=v.current;if(!el)return
  const io=new IntersectionObserver(([e])=>{if(!playing)return;e.isIntersecting?el.play().catch(()=>{}):el.pause()},{threshold:.35})
  io.observe(el);return()=>io.disconnect()},[playing])
 const toggle=()=>{const el=v.current;if(!el)return;if(el.paused){el.play().catch(()=>{});setPlaying(true)}else{el.pause();setPlaying(false)}}
 const box=landscape?'w-full aspect-video':'w-full max-w-xs aspect-[9/16] mx-auto'
 return(<div className={'mt-6 grid gap-6 items-center '+(landscape?'':'md:grid-cols-[auto_1fr]')}>
  <div className={'relative bg-black overflow-hidden '+box}>
   <video ref={v} className="w-full h-full object-cover" muted loop playsInline preload="none" poster={base+'-poster.webp'} aria-label={alt}>
    <source src={base+'.mp4'} type="video/mp4"/><source src={base+'.webm'} type="video/webm"/></video>
   <button onClick={toggle} aria-label={playing?'Pause video':'Play video'} className="absolute bottom-3 right-3 glass rounded-full p-3">{playing?<Pause size={16}/>:<Play size={16}/>}</button></div>
  <div className={landscape?'':'md:pl-4'}><h3 className="text-2xl">{title}</h3><p className="mt-2 text-muted max-w-md">{text}</p>
   <div className="flex flex-wrap gap-3 mt-4">{links.map(l=><Link key={l.to} to={l.to} className="btn">{l.label}</Link>)}</div></div></div>)}

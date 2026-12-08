import type { Order } from '../../types'
import { getProduct } from '../../data/products'
import { ugx, waLink } from '../../utils/format'
export function orderSummary(o:Order){
 const items=o.lines.map(l=>{const p=getProduct(l.slug);return `- ${p?.name??l.slug} (${p?.colour??''}), size ${l.size} x${l.qty}`}).join('\n')
 return `${o.simulated?'[TEST ORDER, payment simulated]\n':''}New order ${o.id}\n${items}\nTotal: ${ugx(o.total)}\nPay via: ${o.provider==='mtn'?'MTN MoMo':'Airtel Money'} (${o.phone})\nName: ${o.name}\nDeliver to: ${o.address}`}
/** Link the CUSTOMER taps to send the order to the store's WhatsApp. Works with no backend. */
export const customerWhatsAppLink=(o:Order)=>waLink(orderSummary(o))
/** Emails the owner via a form endpoint if VITE_ORDER_WEBHOOK_URL is set. Failures never block checkout.
 *  Real automatic alerts you can trust come from a backend after a confirmed payment. */
export async function notifyOwner(o:Order):Promise<boolean>{
 const url=import.meta.env.VITE_ORDER_WEBHOOK_URL
 if(!url)return false
 try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
  body:JSON.stringify({subject:`${o.simulated?'[TEST] ':''}New order ${o.id}`,email:o.email??'',message:orderSummary(o)})})
  return r.ok}catch{return false}}

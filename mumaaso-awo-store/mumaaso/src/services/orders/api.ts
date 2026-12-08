import { supabase } from '../../lib/supabase'
import type { CartLine, Provider } from '../../types'
export interface NewOrder{lines:CartLine[];name:string;phone:string;email:string;address:string;provider:Provider;coupon:string}
export interface PlacedOrder{id:string;token:string;total:number;subtotal:number;discount:number;delivery:number}
const MSG:Record<string,string>={invalid_phone:'Check your phone number.',invalid_email:'Check your email.',invalid_name:'Check your name.',invalid_address:'Check your address.',invalid_size:'That size is not available.',unknown_product:'A product in your bag no longer exists.'}
export const friendly=(e:unknown)=>{const m=(e as {message?:string})?.message||'';if(m.startsWith('out_of_stock'))return `Sorry, ${m.split(':')[1]||'an item'} just sold out or has too little stock.`;return MSG[m]||'We could not place your order. Please try again.'}
/** Server computes every price. The client sends only what was chosen, never amounts. */
export async function placeOrder(o:NewOrder):Promise<PlacedOrder>{
 const {data,error}=await supabase!.rpc('create_order',{p:o});if(error)throw error;return data as PlacedOrder}
export async function cancelOrder(id:string,token:string){await supabase!.rpc('cancel_order',{p_id:id,p_token:token})}
/** DEV ONLY: the database refuses this unless app_settings.env = 'dev'. */
export async function simulatePayment(id:string,token:string){await supabase!.rpc('simulate_payment',{p_id:id,p_token:token})}

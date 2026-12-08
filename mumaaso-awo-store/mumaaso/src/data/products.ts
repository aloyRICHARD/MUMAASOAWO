import raw from './products.json'
import type { Product } from '../types'
import { supabase } from '../lib/supabase'
// Local data is a fallback. When Supabase is configured, live price/stock replace it at startup.
export const products: Product[] = [...(raw as Product[])]
export const getProduct = (slug?: string) => products.find(p => p.slug === slug)
export async function syncProducts(){
 if(!supabase)return
 try{const {data,error}=await supabase.from('products').select('*');if(error||!data?.length)return
  products.splice(0,products.length,...(data as Product[]).map(d=>({...d,tag:d.tag??undefined})))}catch{/* keep local fallback */}}

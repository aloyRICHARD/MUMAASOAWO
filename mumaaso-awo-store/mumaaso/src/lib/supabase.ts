import { createClient } from '@supabase/supabase-js'
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY
/** null when env vars are missing: the site then runs in local-only demo mode. The anon key is public by design; security comes from RLS in supabase/schema.sql. */
export const supabase=url&&key?createClient(url,key):null

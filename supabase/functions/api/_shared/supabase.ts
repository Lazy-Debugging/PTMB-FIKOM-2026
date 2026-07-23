import { createClient } from '@supabase/supabase-js'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

/** Client dengan service_role — bypass RLS. HANYA untuk Edge Function (server-side). */
export const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

/** Jalankan raw SQL via rpc (untuk crypt/gen_salt yang tidak tersedia di supabase-js). */
export async function rawSql(sql: string, params: (string | number | boolean | null)[]) {
  const { data, error } = await supabase.rpc('exec_sql', {
    query_text: sql,
    query_params: params,
  }).catch(() => ({ data: null, error: { message: 'RPC not available' } }))

  if (error) throw error
  return data
}

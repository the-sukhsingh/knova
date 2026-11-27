import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

export function createSupabaseBrowserClient() {
  if (!supabaseUrl || !supabaseKey) return null
  // /auth exchanges PKCE codes explicitly, including password recovery links.
  return createBrowserClient(supabaseUrl, supabaseKey, { auth: { detectSessionInUrl: false } })
}

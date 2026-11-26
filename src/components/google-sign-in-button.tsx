import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { createSupabaseBrowserClient, isSupabaseConfigured } from '#/lib/supabase/client'

export function GoogleSignInButton() {
  const [session, setSession] = useState<Session | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    if (!supabase) return

    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleClick() {
    const supabase = createSupabaseBrowserClient()
    if (!supabase) {
      setMessage('Google sign-in is ready to connect. Copy .env.example to .env.local and add your Supabase URL and publishable key.')
      return
    }

    setBusy(true)
    setMessage('')
    if (session) {
      const { error } = await supabase.auth.signOut()
      if (error) setMessage(error.message)
    } else {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}` },
      })
      if (error) setMessage(error.message)
    }
    setBusy(false)
  }

  return (
    <div className="auth-control">
      <button className="signin-button" type="button" onClick={handleClick} disabled={busy}>
        {session ? <span className="signed-in-avatar">{(session.user.email ?? 'S').slice(0, 1).toUpperCase()}</span> : <span className="google-g">G</span>}
        {busy ? 'Connecting…' : session ? 'Sign out' : 'Sign in'}
      </button>
      {message && <p className="auth-message" role="status">{message}</p>}
      {!isSupabaseConfigured && <span className="sr-only">Supabase environment variables are not configured.</span>}
    </div>
  )
}

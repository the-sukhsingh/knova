import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Link, useLocation, useRouter } from '@tanstack/react-router'
import { createSupabaseBrowserClient, isSupabaseConfigured } from '#/lib/supabase/client'

export function GoogleSignInButton() {
  const router = useRouter()
  const location = useLocation()
  const [session, setSession] = useState<Session | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    if (!supabase) return

    void supabase.auth.getSession().then(({ data }) => setSession(data.session)).catch(() => setMessage('Could not load your session. Please try again.'))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => void router.invalidate(), 0)
    })
    return () => subscription.unsubscribe()
  }, [router])

  async function handleClick() {
    const supabase = createSupabaseBrowserClient()
    if (!supabase) {
      setMessage('Account access is not connected yet.')
      return
    }

    setBusy(true)
    setMessage('')
    try {
      const { error } = await supabase.auth.signOut()
      if (error) setMessage(error.message)
    } catch { setMessage('Could not sign out. Please try again.') }
    finally { setBusy(false) }
  }

  return (
    <div className="auth-control">
      {session ? <button className="signin-button" type="button" onClick={handleClick} disabled={busy}>
        <span className="signed-in-avatar">{(session.user.email ?? 'S').slice(0, 1).toUpperCase()}</span>
        {busy ? 'Signing out…' : 'Sign out'}
      </button> : <Link className="signin-button" to="/auth" search={{ next: `${location.pathname}${location.searchStr}${location.hash ? `#${location.hash}` : ''}`, mode: 'sign-in' }}>Sign in</Link>}
      {message && <p className="auth-message" role="status">{message}</p>}
      {!isSupabaseConfigured && <span className="sr-only">Supabase environment variables are not configured.</span>}
    </div>
  )
}

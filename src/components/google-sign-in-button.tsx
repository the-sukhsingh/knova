import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Link, useLocation, useRouter } from '@tanstack/react-router'
import { createSupabaseBrowserClient, isSupabaseConfigured } from '#/lib/supabase/client'
import { cn } from '#/lib/utils'
import { buttonClass } from '#/components/ui/tokens'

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

  const name = (session?.user.user_metadata?.username as string | undefined) ?? session?.user.email ?? ''

  return (
    <div className="relative">
      {session ? (
        <button className={cn(buttonClass.secondary, 'pl-1')} type="button" onClick={handleClick} disabled={busy} title={name}>
          <span className="flex size-6 items-center justify-center rounded-full bg-zinc-900 text-[0.6875rem] font-semibold text-white" aria-hidden="true">
            {(name || 'S').slice(0, 1).toUpperCase()}
          </span>
          {busy ? 'Signing out…' : 'Sign out'}
        </button>
      ) : (
        <Link
          className={buttonClass.primary}
          to="/auth"
          search={{ next: `${location.pathname}${location.searchStr}${location.hash ? `#${location.hash}` : ''}`, mode: 'sign-in' }}
        >
          Sign in
        </Link>
      )}
      {message && (
        <p className="absolute right-0 top-[calc(100%+0.5rem)] z-40 w-64 rounded-2xl bg-paper p-3 text-[0.8125rem] leading-[1.5] text-zinc-700 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_12px_24px_-8px_rgb(0_0_0/0.14)]" role="status">
          {message}
        </p>
      )}
      {!isSupabaseConfigured && <span className="sr-only">Supabase environment variables are not configured.</span>}
    </div>
  )
}

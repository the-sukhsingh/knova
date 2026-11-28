import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { KnovaMark } from '#/components/site-header'
import { createSupabaseBrowserClient, isSupabaseConfigured } from '../lib/supabase/client'
import { safeAuthNext } from '../lib/auth-navigation'
import '../auth.css'

type Mode = 'sign-in' | 'sign-up' | 'forgot' | 'recovery'
export const Route = createFileRoute('/auth')({
  validateSearch: (search: Record<string, unknown>) => ({
    next: safeAuthNext(search.next),
    mode: (['sign-up', 'forgot', 'recovery'].includes(String(search.mode)) ? search.mode : 'sign-in') as Mode,
    code: typeof search.code === 'string' ? search.code : undefined,
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  head: () => ({ meta: [{ title: 'Sign in | Knova' }, { name: 'robots', content: 'noindex' }, { name: 'referrer', content: 'no-referrer' }] }),
  component: AuthPage,
})

function AuthPage() {
  const search = Route.useSearch()
  const [mode, setMode] = useState<Mode>(search.mode)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(Boolean(search.code))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [canReset, setCanReset] = useState(false)
  const handled = useRef(false)
  const heading = mode === 'sign-up' ? 'Join Knova' : mode === 'forgot' ? 'Reset your password' : mode === 'recovery' ? 'Choose a new password' : 'Welcome back'

  useEffect(() => {
    if (handled.current) return
    handled.current = true
    const client = createSupabaseBrowserClient()
    if (search.error) { setError('This sign-in link could not be verified. Please try again.'); setBusy(false); return }
    if (!client) { setBusy(false); return }
    if (!search.code) {
      if (search.mode === 'recovery') setError('Open the password reset link from your email, or request a new one.')
      return
    }
    void (async () => {
      try {
        const { error: exchangeError } = await client.auth.exchangeCodeForSession(search.code!)
        // Remove the one-time code from the URL after using it.
        window.history.replaceState(window.history.state, '', `/auth?mode=${search.mode}&next=${encodeURIComponent(search.next)}`)
        if (exchangeError) { setError('This link has expired or was opened in a different browser. Please request a new one.'); return }
        if (search.mode === 'recovery') { setCanReset(true); setMode('recovery') }
        else window.location.replace(search.next)
      } catch { setError('Could not verify this link. Please try again.') }
      finally { setBusy(false) }
    })()
  }, [search.code, search.error, search.mode, search.next])

  function switchMode(nextMode: Mode) { setMode(nextMode); setError(''); setMessage(''); setPassword(''); setConfirmation('') }
  function callback(recovery = false) { return `${window.location.origin}/auth?mode=${recovery ? 'recovery' : 'sign-in'}&next=${encodeURIComponent(search.next)}` }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const client = createSupabaseBrowserClient()
    if (!client || busy) return
    setMessage(''); setError('')
    const name = username.trim()
    if (mode === 'sign-up' && (name.length < 2 || name.length > 40 || /[\u0000-\u001f\u007f]/.test(name))) { setError('Choose a username between 2 and 40 characters.'); return }
    if ((mode === 'sign-up' || mode === 'recovery') && password !== confirmation) { setError('The passwords don’t match.'); return }
    setBusy(true)
    try {
      if (mode === 'forgot') {
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: callback(true) })
        if (error) throw error
        setMessage('If an account exists for this email, a reset link is on its way. Open it in this browser.')
      } else if (mode === 'sign-up') {
        const { data, error } = await client.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: callback(), data: { username: name, full_name: name } } })
        if (error) throw error
        setPassword(''); setConfirmation('')
        if (data.session) window.location.replace(search.next)
        else setMessage('Check your email to confirm your account. Open the link in this browser, then sign in.')
      } else if (mode === 'recovery') {
        if (!canReset) { setError('Use the reset link sent to your email first.'); return }
        const { error } = await client.auth.updateUser({ password })
        if (error) throw error
        setPassword(''); setConfirmation(''); setCanReset(false)
        window.location.replace(search.next)
      } else {
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        window.location.replace(search.next)
      }
    } catch (cause) {
      const code = (cause as { code?: string }).code
      setError(code === 'invalid_credentials' ? 'Email or password is incorrect.' : code === 'email_not_confirmed' ? 'Confirm your email before signing in.' : code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' ? 'Too many attempts. Please wait a few minutes and try again.' : code === 'weak_password' ? 'Choose a stronger password with at least 8 characters.' : 'Could not complete this request. Check your details and try again.')
    } finally { setBusy(false) }
  }

  async function google() {
    const client = createSupabaseBrowserClient()
    if (!client || busy) return
    setBusy(true); setError('')
    try {
      const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback() } })
      if (error) throw error
    } catch { setError('Google sign-in is unavailable. Try email and password.'); setBusy(false) }
  }

  return <main className="auth-page">
    <Link to="/" className="auth-home"><KnovaMark className="auth-mark" />Knova</Link>
    <section className="auth-panel" aria-labelledby="auth-title">
      <h1 id="auth-title">{heading}</h1>
      <p>{mode === 'sign-up' ? 'Save your profile and help improve the library.' : mode === 'forgot' ? 'We’ll email you a link to choose a new password.' : mode === 'recovery' ? 'Choose a password you haven’t used before.' : 'Sign in to contribute to the library.'}</p>
      {!isSupabaseConfigured && <p className="auth-notice" role="status">Account access is not connected yet. You can still explore the library.</p>}
      <form onSubmit={submit}>
        {mode === 'sign-up' && <><label htmlFor="auth-username">Username</label><input id="auth-username" type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required minLength={2} maxLength={40} disabled={busy} /><small>Shown on your profile, patches and the leaderboard.</small></>}
        {mode !== 'recovery' && <><label htmlFor="auth-email">Email</label><input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} disabled={busy} /></>}
        {mode !== 'forgot' && <><label htmlFor="auth-password">{mode === 'recovery' ? 'New password' : 'Password'}</label><input id="auth-password" type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === 'sign-in' ? 1 : 8} maxLength={128} disabled={busy} />{mode !== 'sign-in' && <small>At least 8 characters.</small>}</>}
        {(mode === 'sign-up' || mode === 'recovery') && <><label htmlFor="auth-confirm">Confirm password</label><input id="auth-confirm" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={8} maxLength={128} disabled={busy} /></>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-notice" role="status">{message}</p>}
        <button className="auth-submit" disabled={busy || !isSupabaseConfigured || (mode === 'recovery' && !canReset)}>{busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'recovery' ? 'Save password' : 'Sign in'}<ArrowRight size={15} aria-hidden="true" /></button>
      </form>
      {mode === 'sign-in' && <button type="button" className="auth-text-button" onClick={() => switchMode('forgot')} disabled={busy}>Forgot your password?</button>}
      {(mode === 'sign-in' || mode === 'sign-up') && <><div className="auth-divider">or</div><button className="auth-google" type="button" onClick={() => void google()} disabled={busy || !isSupabaseConfigured}>Continue with Google</button></>}
      <div className="auth-switch">{mode === 'sign-in' ? <>New here? <button type="button" onClick={() => switchMode('sign-up')} disabled={busy}>Create an account</button></> : <button type="button" onClick={() => switchMode('sign-in')} disabled={busy}>Back to sign in</button>}</div>
    </section>
    <Link to="/" className="auth-back"><ArrowLeft size={14} aria-hidden="true" />Back to the library</Link>
  </main>
}

import { useEffect, useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, BookOpenCheck, Check, CircleHelp, Save, ShieldCheck } from 'lucide-react'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'
import { getMyProfile, updateMyProfile } from '#/lib/profile.functions'

export const Route = createFileRoute('/profile')({
  loader: () => getMyProfile(),
  component: ProfilePage,
})

function ProfilePage() {
  const { status, profile } = Route.useLoaderData()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(profile?.leaderboard_opt_in ?? false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    setDisplayName(profile?.display_name ?? '')
    setLeaderboardOptIn(profile?.leaderboard_opt_in ?? false)
  }, [profile])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const result = await updateMyProfile({ data: { displayName, leaderboardOptIn } })
      if (result.status === 'saved') setMessage('Your profile settings are saved.')
      else if (result.status === 'sign-in-required') setMessage('Sign in with Google to edit your profile.')
      else setMessage('We couldn’t save your settings. Please try again.')
    } catch {
      setMessage('Choose a display name between 2 and 40 characters, then try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="site-frame profile-page">
      <header className="topbar commonroom-header">
        <Link to="/" className="brand" aria-label="Commonroom home"><span className="brand-mark"><BookOpenCheck size={17} strokeWidth={1.8} /></span><span>commonroom</span></Link>
        <nav className="main-nav" aria-label="Main navigation"><Link to="/">Library</Link><Link to="/review">Editor desk</Link><Link to="/profile" className="nav-active">Profile</Link></nav>
        <div className="top-actions"><MobileNav /><GoogleSignInButton /></div>
      </header>

      <section className="profile-panel">
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR COMMONROOM PROFILE</div>
        <h1>Choose how you <em>show up.</em></h1>
        <p>Your display name appears beside lessons you help publish. The leaderboard is optional and stays off until you turn it on.</p>

        {status === 'not-configured' && <div className="profile-state"><CircleHelp size={20} /><span>Connect Supabase to save profile settings.</span></div>}
        {status === 'sign-in-required' && <div className="profile-state"><CircleHelp size={20} /><span>Sign in with Google before editing your profile.</span></div>}
        {status === 'error' && <div className="profile-state"><CircleHelp size={20} /><span>We couldn’t load your profile. Try signing in again.</span></div>}

        {status === 'ready' && <form className="profile-form" onSubmit={saveProfile}>
          <label htmlFor="display-name">Display name</label>
          <input id="display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={40} required autoComplete="nickname" />
          <label className="profile-opt-in"><input type="checkbox" checked={leaderboardOptIn} onChange={(event) => setLeaderboardOptIn(event.target.checked)} /><span><strong>Show me on the weekly leaderboard</strong><small>When enabled, your display name, points, and public avatar are visible to everyone. Turn this off any time.</small></span></label>
          <div className="profile-privacy"><ShieldCheck size={16} /> If you opt out, your published lessons are credited as “Community contributor.”</div>
          <button type="submit" className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'} {saving ? null : <Save size={15} />}</button>
        </form>}

        {message && <div className="profile-message" role="status"><Check size={15} /> {message}</div>}
      </section>

      <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom<span className="brand-period">.</span></span></Link><span>Your name, your choice.</span><Link to="/" className="back-library"><ArrowLeft size={14} /> Back to library</Link></footer>
    </main>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Check, CircleHelp, ShieldCheck } from 'lucide-react'
import { SiteFooter, SiteHeader } from '#/components/site-header'
import { Section, SettingRow, Switch } from '#/components/admin/shared'
import { buttonClass, inputClass } from '#/components/ui/tokens'
import { cn } from '#/lib/utils'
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
      else if (result.status === 'sign-in-required') setMessage('Sign in to edit your profile.')
      else setMessage('We couldn’t save your settings. Please try again.')
    } catch {
      setMessage('Choose a display name between 2 and 40 characters, then try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-canvas text-zinc-900 antialiased">
      <SiteHeader active="profile" />
      <main className="mx-auto w-full max-w-[44rem] space-y-12 px-5 pb-20 pt-12 sm:px-8">
        <div className="space-y-2">
          <h1 className="text-balance text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[2rem]">Profile</h1>
          <p className="max-w-[58ch] text-pretty text-[0.9375rem] leading-[1.6] text-zinc-500">
            Your display name appears beside lessons you help publish. The leaderboard is optional and stays off until you turn it on.
          </p>
        </div>

        {status !== 'ready' && (
          <div className="flex items-start gap-3 rounded-2xl bg-zinc-50 px-4 py-3.5 text-[0.875rem] text-zinc-600 shadow-[0_0_0_1px_rgb(0_0_0/0.05)]">
            <CircleHelp size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span>
              {status === 'not-configured'
                ? 'Connect Supabase to save profile settings.'
                : status === 'sign-in-required'
                  ? 'Sign in before editing your profile.'
                  : 'We couldn’t load your profile. Try signing in again.'}
            </span>
          </div>
        )}

        {status === 'ready' && (
          <form onSubmit={saveProfile} className="space-y-12">
            <Section title="Identity" description="How other readers and editors see you.">
              <div className="space-y-2">
                <label htmlFor="display-name" className="text-[0.8125rem] font-medium text-zinc-900">Display name</label>
                <input
                  id="display-name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  minLength={2}
                  maxLength={40}
                  required
                  autoComplete="nickname"
                  className={cn(inputClass, 'h-10 w-full px-4 sm:max-w-sm sm:text-[0.875rem]')}
                />
                <p className="text-[0.75rem] text-zinc-500">2 to 40 characters.</p>
              </div>
            </Section>

            <Section title="Privacy" description="Control what appears on public pages.">
              <div>
                <SettingRow
                  label="Show me on the weekly leaderboard"
                  description="Your display name, points and public avatar become visible to everyone. Turn this off any time."
                >
                  <Switch checked={leaderboardOptIn} onChange={() => setLeaderboardOptIn(!leaderboardOptIn)} label="Show me on the weekly leaderboard" />
                </SettingRow>
                <SettingRow
                  label="Lesson credits"
                  description="If you opt out, your published lessons are credited as “Community contributor.”"
                >
                  <ShieldCheck size={16} strokeWidth={1.75} className="text-zinc-400" aria-hidden="true" />
                </SettingRow>
              </div>
            </Section>

            <div className="flex items-center gap-3 border-t border-zinc-200/70 pt-6">
              <button type="submit" className={buttonClass.primary} disabled={saving}>
                {saving ? 'Saving…' : 'Save profile'}
              </button>
              {message && (
                <p className="inline-flex items-center gap-1.5 text-[0.8125rem] text-zinc-600" role="status">
                  <Check size={14} strokeWidth={2} className="text-emerald-600" aria-hidden="true" /> {message}
                </p>
              )}
            </div>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
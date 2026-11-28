import { useState, type FormEvent } from 'react'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { BookOpenCheck, Check, Pause, Play, ShieldCheck, Sparkles, Trash2, UserPlus, X } from 'lucide-react'
import {
  getAdminDashboardData,
  manageAdminAccount,
  reviewContentEdit,
  runAutonomousCycle,
  setAutonomousMode,
} from '#/lib/content-edits.functions'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'

export const Route = createFileRoute('/admin')({
  loader: () => getAdminDashboardData(),
  head: () => ({
    meta: [
      { title: 'Admin panel | Commonroom' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: AdminPage,
})

function AdminPage() {
  const data = Route.useLoaderData()
  const router = useRouter()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [newAdminEmail, setNewAdminEmail] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [autoBusy, setAutoBusy] = useState(false)

  async function handlePatchDecision(
    id: string,
    decision: 'trial' | 'published' | 'paused' | 'rejected',
    replacement: string,
  ) {
    setBusyId(id)
    setStatusMessage('')
    try {
      const result = await reviewContentEdit({
        data: { id, decision, replacement },
      })
      if (result.status === 'reviewed') {
        setStatusMessage(
          decision === 'trial'
            ? 'Patch approved for Flagsmith reader trial.'
            : decision === 'published'
              ? 'Patch promoted to 100% of readers.'
              : decision === 'paused'
                ? 'Patch paused. Readers see the original.'
                : 'Patch rejected.',
        )
        await router.invalidate()
      } else if (result.status === 'stale') {
        setStatusMessage('Chapter content changed since this patch was submitted.')
      } else if (result.status === 'invalid') {
        setStatusMessage('Illustrations must use a valid HTTPS image URL.')
      } else {
        setStatusMessage('Could not update patch. Check for an existing live patch on this block.')
      }
    } catch {
      setStatusMessage('Could not save decision. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleAddAdmin(event: FormEvent) {
    event.preventDefault()
    if (!newAdminEmail.trim()) return
    setStatusMessage('')
    try {
      const result = await manageAdminAccount({
        data: { email: newAdminEmail.trim(), action: 'add' },
      })
      if (result.status === 'saved') {
        setStatusMessage(`Added ${newAdminEmail.trim().toLowerCase()} as admin.`)
        setNewAdminEmail('')
        await router.invalidate()
      } else {
        setStatusMessage('Could not add admin email.')
      }
    } catch {
      setStatusMessage('Enter a valid email address.')
    }
  }

  async function handleRemoveAdmin(email: string) {
    setStatusMessage('')
    const result = await manageAdminAccount({
      data: { email, action: 'remove' },
    })
    if (result.status === 'saved') {
      setStatusMessage(`Removed ${email} from admins.`)
      await router.invalidate()
    } else {
      setStatusMessage('Could not remove admin.')
    }
  }

  async function handleToggleAutonomous(enabled: boolean) {
    setAutoBusy(true)
    setStatusMessage('')
    try {
      const result = await setAutonomousMode({ data: { enabled } })
      if (result.status === 'saved') {
        setStatusMessage(
          enabled
            ? 'Autonomous mode enabled: patches auto-enter Flagsmith trial and promote/pause by feedback.'
            : 'Autonomous mode disabled: manual admin approval required.',
        )
        await router.invalidate()
      } else {
        setStatusMessage('Could not update autonomous mode.')
      }
    } finally {
      setAutoBusy(false)
    }
  }

  async function handleRunAutonomousCycle() {
    setAutoBusy(true)
    setStatusMessage('')
    try {
      const result = await runAutonomousCycle()
      if (result.status === 'done' && result.summary) {
        setStatusMessage(
          `Autonomous cycle complete: ${result.summary.auto_trialed_count} trialed, ${result.summary.promoted_count} promoted, ${result.summary.paused_count} paused.`,
        )
        await router.invalidate()
      } else {
        setStatusMessage('Could not run autonomous cycle.')
      }
    } finally {
      setAutoBusy(false)
    }
  }

  return (
    <div id="top" className="min-h-screen bg-white text-zinc-900">
      <header className="topbar site-frame commonroom-header">
        <Link to="/" className="brand" aria-label="Commonroom home">
          <span className="brand-mark">
            <BookOpenCheck size={17} strokeWidth={1.8} />
          </span>
          <span>commonroom</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link to="/" hash="library">Library</Link>
          <Link to="/review">Editor desk</Link>
          <Link to="/admin" className="nav-active">Admin</Link>
          <Link to="/profile">Profile</Link>
        </nav>
        <div className="top-actions">
          <MobileNav />
          <GoogleSignInButton />
        </div>
      </header>

      <main className="site-frame py-10 max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
              Admin & Flagsmith Rollout Panel
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Approve reader patches, govern Flagsmith rollouts, run autonomous feedback promotion, and manage admin access.
            </p>
          </div>
          {data.email && (
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700">
              <ShieldCheck size={14} className="text-emerald-700" aria-hidden="true" />
              {data.email}
            </span>
          )}
        </div>

        {statusMessage && (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {statusMessage}
          </div>
        )}

        {data.status === 'sign-in' && (
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 space-y-3">
            <h2 className="text-lg font-semibold">Sign in required</h2>
            <p className="text-sm text-zinc-600">Sign in with an authorized admin account (such as sukhaji65@gmail.com).</p>
            <GoogleSignInButton />
          </div>
        )}

        {data.status === 'forbidden' && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-2">
            <h2 className="text-lg font-semibold text-amber-950">Admin access required</h2>
            <p className="text-sm text-amber-900">
              Signed in as <strong>{data.email ?? 'unknown'}</strong>. Ask the top admin (sukhaji65@gmail.com) to add your email on this panel.
            </p>
          </div>
        )}

        {data.status === 'ready' && (
          <>
            {/* Autonomous & Flagsmith Governance */}
            <section className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
                    <Sparkles size={18} className="text-emerald-700" aria-hidden="true" />
                    Autonomous Flagsmith Rollout
                  </h2>
                  <p className="mt-1 text-sm text-zinc-600">
                    When enabled, reader patches enter Flagsmith trial automatically, scale from 10% to 100% on positive feedback, and auto-pause on poor ratings.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={autoBusy}
                    onClick={() => void handleToggleAutonomous(!data.autonomous)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium border transition ${
                      data.autonomous
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
                    }`}
                  >
                    {data.autonomous ? 'Autonomous: ON' : 'Autonomous: OFF'}
                  </button>
                  <button
                    type="button"
                    disabled={autoBusy}
                    onClick={() => void handleRunAutonomousCycle()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
                  >
                    <Play size={14} aria-hidden="true" />
                    Run cycle now
                  </button>
                </div>
              </div>

              {data.flags && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                  <div className="rounded-xl border border-zinc-200 bg-white p-3">
                    <div className="text-zinc-500">Flagsmith SDK</div>
                    <div className="mt-1 font-medium text-zinc-900">
                      {data.flags.flagsmithConfigured ? 'Connected' : 'Local fallback'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-3">
                    <div className="text-zinc-500">Submissions flag</div>
                    <div className="mt-1 font-medium text-zinc-900">
                      {data.flags.submissions ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-3">
                    <div className="text-zinc-500">Rollout flag</div>
                    <div className="mt-1 font-medium text-zinc-900">
                      {data.flags.rollout ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-3">
                    <div className="text-zinc-500">Policy threshold</div>
                    <div className="mt-1 font-medium text-zinc-900">
                      {Math.round(data.flags.policy.minimumHelpful * 100)}% / {data.flags.policy.minimumVotes} votes
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Reader Patches */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-zinc-900">
                  Reader patches ({data.patches.length})
                </h2>
              </div>

              {data.patches.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600">
                  No patches submitted yet. Open any chapter, click <strong>Edit components</strong> in the top-right, and submit a change.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.patches.map((patch) => {
                    const totalVotes = patch.positive + patch.negative
                    const helpfulPct = totalVotes > 0 ? Math.round((patch.positive / totalVotes) * 100) : 0
                    const currentDraft = drafts[patch.id] ?? patch.replacement
                    return (
                      <article
                        key={patch.id}
                        className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-medium text-zinc-800">
                              {patch.status}
                            </span>
                            <span className="text-zinc-600">
                              By <strong>{patch.author_name}</strong>
                            </span>
                            <span className="text-zinc-500">
                              Chapter: <strong>{patch.lesson_slug}</strong>
                            </span>
                            <span className="font-mono text-zinc-500">
                              #{patch.block_key}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-zinc-600">
                            <span>
                              {patch.positive} helpful / {patch.negative} not helpful
                              {totalVotes > 0 ? ` (${helpfulPct}%)` : ''}
                            </span>
                            <span className="rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-800">
                              Flagsmith: {patch.audience}%
                            </span>
                            <Link
                              to="/lessons/$slug"
                              params={{ slug: patch.lesson_slug }}
                              className="text-emerald-700 font-medium hover:underline"
                            >
                              Open chapter
                            </Link>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs font-medium text-zinc-500 mb-1.5">Original</div>
                            <blockquote className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700 whitespace-pre-wrap">
                              {patch.original}
                            </blockquote>
                          </div>
                          <div>
                            <label
                              htmlFor={`admin-patch-${patch.id}`}
                              className="block text-xs font-medium text-zinc-500 mb-1.5"
                            >
                              Proposed replacement
                            </label>
                            <textarea
                              id={`admin-patch-${patch.id}`}
                              rows={4}
                              readOnly={patch.status !== 'submitted'}
                              value={currentDraft}
                              onChange={(e) =>
                                setDrafts((prev) => ({ ...prev, [patch.id]: e.target.value }))
                              }
                              className="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                          {(patch.status === 'submitted' || patch.status === 'paused') && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => void handlePatchDecision(patch.id, 'trial', currentDraft)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              <Check size={14} aria-hidden="true" />
                              {patch.status === 'paused' ? 'Resume Flagsmith trial' : 'Approve & start Flagsmith trial'}
                            </button>
                          )}
                          {(patch.status === 'submitted' || patch.status === 'trial' || patch.status === 'paused') && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => void handlePatchDecision(patch.id, 'published', currentDraft)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Promote 100%
                            </button>
                          )}
                          {(patch.status === 'trial' || patch.status === 'published') && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => void handlePatchDecision(patch.id, 'paused', currentDraft)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                            >
                              <Pause size={14} aria-hidden="true" />
                              Pause rollout
                            </button>
                          )}
                          {patch.status === 'submitted' && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => void handlePatchDecision(patch.id, 'rejected', currentDraft)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              <X size={14} aria-hidden="true" />
                              Reject
                            </button>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Admin Accounts Management */}
            <section className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 space-y-4">
              <h2 className="text-lg font-semibold text-zinc-900">Admin accounts</h2>
              <form onSubmit={handleAddAdmin} className="flex flex-wrap gap-2">
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Add admin email (e.g. teammate@example.com)"
                  aria-label="New admin email"
                  className="flex-1 min-w-[240px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  <UserPlus size={15} aria-hidden="true" />
                  Add admin
                </button>
              </form>

              <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
                {data.admins.map((admin) => (
                  <li key={admin.email} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <span className="font-medium text-zinc-900">{admin.email}</span>
                      {admin.is_top_admin ? (
                        <span className="ml-2 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                          Top admin
                        </span>
                      ) : (
                        admin.added_by && (
                          <span className="ml-2 text-xs text-zinc-500">
                            Added by {admin.added_by}
                          </span>
                        )
                      )}
                    </div>
                    {!admin.is_top_admin && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveAdmin(admin.email)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-red-700"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft, BookOpenCheck, GitPullRequestArrow, ShieldCheck, SlidersHorizontal, Users } from 'lucide-react'
import {
  getAdminDashboardData,
  manageAdminAccount,
  reviewContentEdit,
  runAutonomousCycle,
  setAutonomousMode,
  type AdminPatchRow,
} from '#/lib/content-edits.functions'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { PatchesView, type Decision } from '#/components/admin/patches-view'
import { AdminsView } from '#/components/admin/admins-view'
import { RolloutView } from '#/components/admin/rollout-view'

type View = 'patches' | 'admins' | 'rollout'
const VIEWS: View[] = ['patches', 'admins', 'rollout']

export const Route = createFileRoute('/admin')({
  validateSearch: (search: Record<string, unknown>): { view?: View } =>
    VIEWS.includes(search.view as View) && search.view !== 'patches' ? { view: search.view as View } : {},
  loader: () => getAdminDashboardData(),
  head: () => ({
    meta: [
      { title: 'Admin | Commonroom' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: AdminPage,
})

type Toast = { id: number; tone: 'ok' | 'error'; text: string }

const DECISION_STATUS: Record<Decision, AdminPatchRow['status']> = {
  trial: 'trial',
  published: 'published',
  paused: 'paused',
  rejected: 'rejected',
}

const DECISION_DONE: Record<Decision, string> = {
  trial: 'Trial started',
  published: 'Published to all readers',
  paused: 'Rollout paused',
  rejected: 'Patch rejected',
}

function AdminPage() {
  const data = Route.useLoaderData()
  const { view = 'patches' } = Route.useSearch()
  const navigate = useNavigate({ from: '/admin' })
  const router = useRouter()

  // Optimistic status changes, cleared whenever fresh server data arrives.
  const [overrides, setOverrides] = useState<Record<string, Partial<AdminPatchRow>>>({})
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastId = useRef(0)

  useEffect(() => setOverrides({}), [data])

  const notify = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = ++toastId.current
    setToasts((prev) => [...prev.slice(-2), { id, tone, text }])
    window.setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), 4000)
  }, [])

  const patches = useMemo(
    () => data.patches.map((patch) => (overrides[patch.id] ? { ...patch, ...overrides[patch.id] } : patch)),
    [data.patches, overrides],
  )

  const setBusy = (ids: string[], on: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })

  async function applyDecision(patch: AdminPatchRow, decision: Decision, replacement: string) {
    try {
      const result = await reviewContentEdit({ data: { id: patch.id, decision, replacement } })
      if (result.status === 'reviewed') {
        setOverrides((prev) => ({
          ...prev,
          [patch.id]: { status: DECISION_STATUS[decision], replacement, reviewed_at: new Date().toISOString() },
        }))
        return null
      }
      return result.status === 'stale'
        ? 'The chapter changed since this patch was submitted.'
        : result.status === 'invalid'
          ? 'Illustrations need a valid HTTPS image URL.'
          : result.status === 'sign-in'
            ? 'Your session expired. Sign in again.'
            : 'Could not update. Another live patch may exist on this block.'
    } catch {
      return 'Could not save the decision. Try again.'
    }
  }

  async function handleDecision(patch: AdminPatchRow, decision: Decision, replacement: string) {
    setBusy([patch.id], true)
    const error = await applyDecision(patch, decision, replacement)
    setBusy([patch.id], false)
    if (error) notify(error, 'error')
    else {
      notify(DECISION_DONE[decision])
      void router.invalidate()
    }
  }

  async function handleBulk(targets: AdminPatchRow[], decision: Decision) {
    const ids = targets.map((patch) => patch.id)
    setBusy(ids, true)
    let failed = 0
    // Small batches keep the server responsive with large selections.
    for (let i = 0; i < targets.length; i += 5) {
      const results = await Promise.all(
        targets.slice(i, i + 5).map((patch) => applyDecision(patch, decision, patch.replacement)),
      )
      failed += results.filter(Boolean).length
    }
    setBusy(ids, false)
    const done = targets.length - failed
    notify(
      failed
        ? `${done} updated, ${failed} could not be updated.`
        : `${DECISION_DONE[decision]} for ${done} patch${done === 1 ? '' : 'es'}.`,
      failed ? 'error' : 'ok',
    )
    void router.invalidate()
  }

  async function handleAddAdmin(email: string) {
    try {
      const result = await manageAdminAccount({ data: { email, action: 'add' } })
      if (result.status === 'saved') {
        notify(`Added ${email}`)
        await router.invalidate()
        return true
      }
      notify('Could not add that admin.', 'error')
    } catch {
      notify('Enter a valid email address.', 'error')
    }
    return false
  }

  async function handleRemoveAdmin(email: string) {
    try {
      const result = await manageAdminAccount({ data: { email, action: 'remove' } })
      if (result.status === 'saved') {
        notify(`Removed ${email}`)
        await router.invalidate()
        return true
      }
    } catch {}
    notify('Could not remove that admin.', 'error')
    return false
  }

  async function handleToggleAutonomous(enabled: boolean) {
    try {
      const result = await setAutonomousMode({ data: { enabled } })
      if (result.status === 'saved') {
        notify(enabled ? 'Autonomous mode on' : 'Autonomous mode off')
        await router.invalidate()
        return
      }
    } catch {}
    notify('Could not update autonomous mode.', 'error')
  }

  async function handleRunCycle() {
    try {
      const result = await runAutonomousCycle()
      if (result.status === 'done' && result.summary) {
        notify('Rollout cycle complete')
        void router.invalidate()
        return result.summary
      }
    } catch {}
    notify('Could not run the rollout cycle.', 'error')
    return null
  }

  if (data.status !== 'ready') return <AccessState status={data.status} email={data.email} />

  const needsReview = patches.filter((patch) => patch.status === 'submitted').length
  const nav: Array<{ id: View; label: string; icon: ReactNode; count?: number }> = [
    { id: 'patches', label: 'Patches', icon: <GitPullRequestArrow size={15} />, count: needsReview },
    { id: 'admins', label: 'Admins', icon: <Users size={15} /> },
    { id: 'rollout', label: 'Rollout settings', icon: <SlidersHorizontal size={15} /> },
  ]
  const go = (id: View) => navigate({ search: id === 'patches' ? {} : { view: id }, replace: true })

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-zinc-900 antialiased md:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-zinc-200 bg-zinc-50/70 md:w-56 md:border-b-0 md:border-r">
        <div className="flex h-12 items-center gap-2 px-4">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-zinc-900 text-white">
            <BookOpenCheck size={12} strokeWidth={2} />
          </span>
          <span className="text-[13px] font-semibold">Commonroom</span>
          <span className="text-[12px] text-zinc-400">Admin</span>
        </div>
        <nav aria-label="Admin sections" className="flex gap-0.5 overflow-x-auto px-2 pb-2 md:flex-col md:pb-0">
          {nav.map((item) => {
            const active = view === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-8 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors ${
                  active ? 'bg-zinc-200/60 font-medium text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <span className={active ? 'text-zinc-900' : 'text-zinc-400'}>{item.icon}</span>
                {item.label}
                {item.count ? (
                  <span className="ml-auto rounded-full bg-zinc-900 px-1.5 text-[10.5px] font-medium tabular-nums leading-4 text-white">
                    {item.count > 999 ? '999+' : item.count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>
        <div className="mt-auto hidden space-y-1 border-t border-zinc-200 p-3 md:block">
          {data.email && (
            <p className="flex items-center gap-1.5 truncate text-[12px] text-zinc-500" title={data.email}>
              <ShieldCheck size={13} className="shrink-0 text-zinc-400" aria-hidden="true" />
              <span className="truncate">{data.email}</span>
            </p>
          )}
          <Link to="/" className="flex items-center gap-1.5 text-[12px] text-zinc-500 hover:text-zinc-900">
            <ArrowLeft size={13} aria-hidden="true" /> Back to site
          </Link>
        </div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {view === 'patches' && (
          <PatchesView patches={patches} busyIds={busyIds} onDecision={handleDecision} onBulkDecision={handleBulk} />
        )}
        {view === 'admins' && (
          <AdminsView admins={data.admins} currentEmail={data.email} onAdd={handleAddAdmin} onRemove={handleRemoveAdmin} />
        )}
        {view === 'rollout' && (
          <RolloutView
            autonomous={data.autonomous}
            flags={data.flags}
            patches={patches}
            onToggleAutonomous={handleToggleAutonomous}
            onRunCycle={handleRunCycle}
          />
        )}
      </main>

      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-lg border px-3 py-2 text-[12.5px] shadow-[0_4px_16px_rgba(0,0,0,0.08)] ${
              toast.tone === 'error' ? 'border-rose-200 bg-white text-rose-700' : 'border-zinc-200 bg-white text-zinc-800'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  )
}

function AccessState({ status, email }: { status: 'sign-in' | 'forbidden' | 'not-configured'; email: string | null }) {
  const content = {
    'sign-in': {
      title: 'Sign in to continue',
      body: 'Use an admin Google account to open the admin panel.',
      action: <GoogleSignInButton />,
    },
    forbidden: {
      title: 'You don’t have access',
      body: `Signed in as ${email ?? 'an unknown account'}. Ask an existing admin to add this email.`,
      action: null,
    },
    'not-configured': {
      title: 'Supabase isn’t connected',
      body: 'Set the Supabase environment variables to use the admin panel.',
      action: null,
    },
  }[status]
  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-zinc-200 bg-white p-6 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
          <BookOpenCheck size={15} />
        </span>
        <div className="space-y-1">
          <h1 className="text-[15px] font-semibold text-zinc-900">{content.title}</h1>
          <p className="text-[13px] text-zinc-500">{content.body}</p>
        </div>
        {content.action}
        <Link to="/" className="block text-[12.5px] text-zinc-500 hover:text-zinc-900">Back to site</Link>
      </div>
    </main>
  )
}

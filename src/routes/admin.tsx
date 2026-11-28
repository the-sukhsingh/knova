import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { BookOpenCheck } from 'lucide-react'
import {
  getAdminDashboardData,
  getExperimentResults,
  manageAdminAccount,
  reviewContentEdit,
  runAutonomousCycle,
  setAutonomousMode,
  setPatchRollout,
  type AdminPatchRow,
} from '#/lib/content-edits.functions'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { PatchesView, type Decision } from '#/components/admin/patches-view'
import { AdminsView } from '#/components/admin/admins-view'
import { RolloutView } from '#/components/admin/rollout-view'
import { ExperimentsView, type Experiment } from '#/components/admin/experiments-view'
import { AdminSidebar, useSidebarCollapse } from '#/components/admin/admin-sidebar'

type View = 'patches' | 'experiments' | 'admins' | 'rollout'
const VIEWS: View[] = ['patches', 'experiments', 'admins', 'rollout']

export const Route = createFileRoute('/admin')({
  validateSearch: (search: Record<string, unknown>): { view?: View } =>
    VIEWS.includes(search.view as View) && search.view !== 'patches' ? { view: search.view as View } : {},
  loader: async () => {
    const [dashboard, experiment] = await Promise.all([getAdminDashboardData(), getExperimentResults()])
    return { ...dashboard, experiment: experiment.experiment }
  },
  head: () => ({
    meta: [
      { title: 'Admin | Knova' },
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
  const sidebar = useSidebarCollapse()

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

  async function handleRollout(patch: AdminPatchRow, percent: number | null) {
    try {
      const result = await setPatchRollout({ data: { id: patch.id, percent } })
      if (result.status === 'saved') {
        setOverrides((prev) => ({
          ...prev,
          [patch.id]: {
            ...prev[patch.id],
            audienceOverride: percent,
            ...(percent !== null && patch.status === 'trial' ? { audience: percent } : {}),
          },
        }))
        notify(percent === null ? 'Audience set to automatic' : `Audience pinned to ${percent}%`)
        void router.invalidate()
        return true
      }
      notify(
        result.status === 'not-configured'
          ? 'Manual audiences need SUPABASE_SECRET_KEY on the server.'
          : 'Could not save the rollout. Is the overrides migration applied?',
        'error',
      )
    } catch {
      notify('Could not save the rollout. Try again.', 'error')
    }
    return false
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
  const go = (id: View) => navigate({ search: id === 'patches' ? {} : { view: id }, replace: true })

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-zinc-900 antialiased md:flex-row">
      <AdminSidebar
        view={view}
        onNavigate={go}
        needsReview={needsReview}
        email={data.email}
        collapsed={sidebar.collapsed}
        instant={sidebar.instant}
        onToggle={sidebar.toggle}
      />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {view === 'patches' && (
          <PatchesView patches={patches} busyIds={busyIds} onDecision={handleDecision} onBulkDecision={handleBulk} onRollout={handleRollout} />
        )}
        {view === 'experiments' && (
          <ExperimentsView
            experiment={data.experiment as Experiment | null}
            patches={patches}
            busy={data.experiment ? busyIds.has((data.experiment as Experiment).patchId) : false}
            onShip={(patch) => handleDecision(patch, 'published', patch.replacement)}
          />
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
            className={`pointer-events-auto flex items-center gap-2 rounded-full border border-transparent bg-zinc-900 py-2 pl-3 pr-4 text-[0.8125rem] text-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_8px_24px_-6px_rgb(0_0_0/0.25)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-2 starting:opacity-0 motion-reduce:starting:translate-y-0`}
          >
            <span className={`size-1.5 shrink-0 rounded-full ${toast.tone === 'error' ? 'bg-rose-400' : 'bg-emerald-400'}`} aria-hidden="true" />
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
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-sm space-y-5 rounded-3xl border border-transparent bg-paper p-8 text-center shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.12)]">
        <span className="mx-auto flex size-10 items-center justify-center rounded-[0.875rem] bg-zinc-900 text-white shadow-[0_1px_2px_rgb(0_0_0/0.2),inset_0_1px_0_rgb(255_255_255/0.12)]">
          <BookOpenCheck size={18} strokeWidth={1.75} />
        </span>
        <div className="space-y-1">
          <h1 className="text-balance text-[1.0625rem] font-semibold leading-[1.3] text-zinc-900">{content.title}</h1>
          <p className="text-pretty text-[0.8125rem] leading-[1.5] text-zinc-500">{content.body}</p>
        </div>
        {content.action}
        <Link to="/" className="inline-flex h-8 items-center rounded-full px-3 text-[0.8125rem] text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900">Back to site</Link>
      </div>
    </main>
  )
}

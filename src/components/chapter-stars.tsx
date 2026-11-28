import { useState } from 'react'
import { Star } from 'lucide-react'
import { toggleChapterStar, type ChapterStarSummary } from '#/lib/chapter-stars.functions'
import { cn } from '#/lib/utils'
import { surfaceClass } from '#/components/ui/tokens'

export function ChapterStars({
  lessonSlug,
  initial,
}: {
  lessonSlug: string
  initial: ChapterStarSummary
}) {
  const [summary, setSummary] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  if (!summary.enabled) return null

  async function handleToggle() {
    if (busy) return
    setBusy(true)
    setNote('')
    try {
      const result = await toggleChapterStar({ data: lessonSlug })
      if (result.status === 'saved') {
        const nextTotal = result.totalStars
        setSummary((current) => ({
          ...current,
          userStarred: result.starred,
          totalStars: nextTotal,
          patchers: current.patchers.map((p) => ({
            ...p,
            starsEarned: nextTotal,
          })),
        }))
        setNote(
          result.starred
            ? 'Starred. Each unique patcher in this chapter gets one star.'
            : 'Star removed.',
        )
      } else if (result.status === 'sign-in') {
        setNote('Sign in to star this chapter.')
      } else if (result.status === 'disabled') {
        setNote('Chapter stars are currently disabled in Flagsmith.')
      } else {
        setNote('Could not update star. Please try again.')
      }
    } catch {
      setNote('Could not update star. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="chapter-stars-heading" className={cn(surfaceClass, 'rounded-3xl p-5 sm:p-6')}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 id="chapter-stars-heading" className="text-[0.9375rem] font-semibold text-(--ws-ink)">Star this chapter</h2>
          <p className="max-w-[56ch] text-pretty text-[0.8125rem] leading-[1.5] text-(--ws-muted)">
            Each star rewards every unique patcher in this chapter once, however many patches they wrote.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={summary.userStarred}
          disabled={busy}
          onClick={() => void handleToggle()}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-full pl-3 pr-1 text-[0.8125rem] font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] disabled:opacity-50',
            summary.userStarred
              ? 'bg-amber-50 text-amber-800 shadow-[0_0_0_1px_rgb(245_158_11/0.3)]'
              : 'bg-(--ws-surface) text-(--ws-subtle) shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.04)] hover:text-(--ws-ink)',
          )}
        >
          <Star size={14} strokeWidth={1.75} fill={summary.userStarred ? 'currentColor' : 'none'} aria-hidden="true" />
          {summary.userStarred ? 'Starred' : 'Give star'}
          <span className={cn('ml-0.5 rounded-full px-2 py-0.5 text-[0.75rem] tabular-nums', summary.userStarred ? 'bg-amber-100/80' : 'bg-(--ws-inset) text-(--ws-muted)')}>
            {summary.totalStars}
          </span>
        </button>
      </div>

      {note && (
        <p className="mt-3 text-[0.8125rem] text-(--ws-muted)" role="status">
          {note}
        </p>
      )}

      {summary.patchers.length > 0 && (
        <div className="mt-5 border-t border-(--ws-rule) pt-4">
          <h3 className="text-[0.75rem] font-medium text-(--ws-muted)">
            Chapter patchers <span className="tabular-nums text-zinc-400">{summary.uniquePatchers}</span>
          </h3>
          <ul className="mt-2">
            {summary.patchers.map((patcher) => (
              <li key={patcher.authorId} className="flex items-center gap-3 py-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-(--ws-inset) text-[0.6875rem] font-semibold uppercase text-(--ws-muted)" aria-hidden="true">
                  {patcher.displayName.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium text-(--ws-ink)">{patcher.displayName}</span>
                  <span className="block text-[0.75rem] text-(--ws-muted)">
                    <span className="tabular-nums">{patcher.patchCount}</span> {patcher.patchCount === 1 ? 'patch' : 'patches'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[0.75rem] tabular-nums text-(--ws-muted)">
                  <Star size={12} fill="currentColor" className="text-amber-500" aria-hidden="true" />
                  {patcher.starsEarned} {patcher.starsEarned === 1 ? 'star' : 'stars'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
import { useState } from 'react'
import { Star } from 'lucide-react'
import { toggleChapterStar, type ChapterStarSummary } from '#/lib/chapter-stars.functions'
import { cn } from '#/lib/utils'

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

  const patchers = summary.patchers
  const names = patchers.slice(0, 3).map((patcher) => patcher.displayName).join(', ')
  const more = patchers.length - 3

  return (
    <section aria-labelledby="chapter-stars-heading" className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
      <div className="min-w-0 flex-1">
        <h2 id="chapter-stars-heading" className="text-[0.9375rem] font-normal text-(--ws-ink)">Star this chapter</h2>
        <p className="mt-0.5 text-[0.8125rem] text-(--ws-muted)" role="status">
          {note ||
            (patchers.length
              ? `Thanks ${names}${more > 0 ? ` and ${more} more` : ''}. Each star goes to every patcher once.`
              : 'Each star goes once to every reader who improved this chapter.')}
        </p>
      </div>
      <button
        type="button"
        aria-pressed={summary.userStarred}
        disabled={busy}
        onClick={() => void handleToggle()}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] disabled:opacity-50',
          summary.userStarred ? 'bg-(--ws-action) text-(--ws-action-ink)' : 'text-(--ws-subtle) hover:bg-(--ws-inset) hover:text-(--ws-ink)',
        )}
      >
        <Star size={13} strokeWidth={1.75} fill={summary.userStarred ? 'currentColor' : 'none'} aria-hidden="true" />
        {summary.userStarred ? 'Starred' : 'Star'}
        <span className="tabular-nums opacity-60">{summary.totalStars}</span>
      </button>
    </section>
  )
}
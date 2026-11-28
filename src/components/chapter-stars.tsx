import { useState } from 'react'
import { Star } from 'lucide-react'
import { toggleChapterStar, type ChapterStarSummary } from '#/lib/chapter-stars.functions'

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
            ? 'Starred! Each unique patcher in this chapter receives 1 star.'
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
    <section className="rail-card chapter-stars-panel" aria-labelledby="chapter-stars-heading">
      <div className="chapter-stars-top">
        <div>
          <h2 id="chapter-stars-heading">Star this chapter</h2>
          <p className="chapter-stars-desc">
            Every star rewards each unique patcher in this chapter once, regardless of how many patches they contributed.
          </p>
        </div>
        <button
          type="button"
          className="chapter-star-button"
          aria-pressed={summary.userStarred}
          disabled={busy}
          onClick={() => void handleToggle()}
        >
          <Star
            size={16}
            strokeWidth={1.75}
            fill={summary.userStarred ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span>{summary.userStarred ? 'Starred' : 'Give star'}</span>
          <span className="chapter-star-count">{summary.totalStars}</span>
        </button>
      </div>

      {note && (
        <p className="chapter-stars-note" role="status">
          {note}
        </p>
      )}

      {summary.patchers.length > 0 && (
        <div className="chapter-patchers-list">
          <h3>Chapter patchers ({summary.uniquePatchers})</h3>
          <ul>
            {summary.patchers.map((patcher) => (
              <li key={patcher.authorId} className="chapter-patcher-row">
                <span>
                  <strong>{patcher.displayName}</strong>
                  <small>
                    {patcher.patchCount}{' '}
                    {patcher.patchCount === 1 ? 'patch' : 'patches'}
                  </small>
                </span>
                <span className="chapter-patcher-stars">
                  <Star size={13} fill="currentColor" aria-hidden="true" />
                  <span>
                    {patcher.starsEarned}{' '}
                    {patcher.starsEarned === 1 ? 'star' : 'stars'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

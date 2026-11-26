import { useState } from 'react'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { ArrowLeft, ArrowUpRight, BookOpenCheck, Check, CircleHelp, Clock3, ShieldCheck, ThumbsDown, ThumbsUp } from 'lucide-react'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { getRevisionReviewQueue, reviewLessonSuggestion } from '#/lib/review.functions'

export const Route = createFileRoute('/review')({
  loader: () => getRevisionReviewQueue(),
  component: ReviewPage,
})

function ReviewPage() {
  const { status, suggestions } = Route.useLoaderData()
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [contentDrafts, setContentDrafts] = useState<Record<string, string>>({})

  async function decide(revisionId: string, decision: 'accepted' | 'rejected', publishedContent: { sections: Array<Record<string, string>> } | null = null) {
    setBusyId(revisionId)
    setMessage('')
    try {
      const result = await reviewLessonSuggestion({ data: { revisionId, decision, note: notes[revisionId] ?? '', publishedContent } })
      if (result.status === 'reviewed') {
        setMessage(decision === 'accepted' ? 'Revised lesson published. Contributor and reviewer points were awarded.' : 'Suggestion declined and reviewer points were awarded.')
        await router.invalidate()
      } else if (result.status === 'sign-in-required') setMessage('Sign in with a reviewer account to continue.')
      else if (result.status === 'forbidden') setMessage('This account does not have reviewer access.')
      else setMessage('We could not save that review. Please retry.')
    } catch {
      setMessage('We could not save that review. Please retry.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="site-frame review-page">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={19} /></span><span>commonroom<span className="brand-period">.</span></span></Link>
        <nav className="main-nav" aria-label="Main navigation"><Link to="/">Library</Link><Link to="/review" className="nav-active">Editor desk</Link><Link to="/profile">Profile</Link></nav>
        <GoogleSignInButton />
      </header>

      <section className="review-heading">
        <div className="eyebrow"><span className="eyebrow-dot" /> THE EDITOR DESK</div>
        <h1>Good ideas, <em>carefully tended.</em></h1>
        <p>Reader suggestions stay private until a reviewer checks them. Edit the full lesson draft below, then publish the clearer version or decline the suggestion.</p>
        <div className="review-policy"><ShieldCheck size={16} /> Only reviewer accounts can see or decide suggestions.</div>
      </section>

      {message && <div className="review-message" role="status">{message}</div>}
      {status === 'not-configured' && <div className="review-empty"><CircleHelp size={25} /><strong>Connect Supabase to open the review desk.</strong><span>Suggestions saved in the browser demo are private to that browser and do not appear here.</span></div>}
      {status === 'sign-in-required' && <div className="review-empty"><CircleHelp size={25} /><strong>Sign in to continue.</strong><span>Use a reviewer account to open the editor desk.</span></div>}
      {status === 'forbidden' && <div className="review-empty"><ShieldCheck size={25} /><strong>Reviewer access required.</strong><span>This account can read lessons and suggest improvements, but cannot review other readers’ drafts.</span></div>}
      {status === 'error' && <div className="review-empty"><CircleHelp size={25} /><strong>The review queue could not load.</strong><span>Check the Supabase migration status and try again.</span></div>}
      {status === 'ready' && suggestions.length === 0 && <div className="review-empty"><Check size={25} /><strong>The queue is clear.</strong><span>New reader suggestions will appear here for review.</span></div>}

      {status === 'ready' && suggestions.length > 0 && <section className="review-queue" aria-label="Suggestions waiting for review">
        {suggestions.map((suggestion) => <article className="review-card" key={suggestion.revision_id}>
          <div className="review-card-top"><span className="review-kind">{suggestion.suggestion_type}</span><span className="review-date"><Clock3 size={13} /> {suggestion.submitted_at ? new Date(suggestion.submitted_at).toISOString().slice(0, 10) : 'Recently'}</span></div>
          <Link to="/lessons/$slug" params={{ slug: suggestion.lesson_slug }} className="review-lesson">{suggestion.lesson_title} <ArrowUpRight size={14} /></Link>
          <blockquote>{suggestion.suggestion_note}</blockquote>
          <div className="review-author">Suggested by <strong>{suggestion.author_name}</strong></div>
          <label className="review-note-label" htmlFor={`review-note-${suggestion.revision_id}`}>Private reviewer note <span>optional</span></label>
          <textarea id={`review-note-${suggestion.revision_id}`} rows={2} maxLength={800} value={notes[suggestion.revision_id] ?? ''} onChange={(event) => setNotes((current) => ({ ...current, [suggestion.revision_id]: event.target.value }))} placeholder="Add a note for the contributor…" />
          <label className="review-note-label" htmlFor={`lesson-content-${suggestion.revision_id}`}>Edit the full lesson content <span>JSON · required to publish</span></label>
          <textarea className="review-content-editor" id={`lesson-content-${suggestion.revision_id}`} rows={12} value={contentDrafts[suggestion.revision_id] ?? JSON.stringify(suggestion.active_content ?? { sections: [] }, null, 2)} onChange={(event) => setContentDrafts((current) => ({ ...current, [suggestion.revision_id]: event.target.value }))} spellCheck={false} />
          <div className="review-actions"><button type="button" className="review-decline" disabled={busyId === suggestion.revision_id} onClick={() => void decide(suggestion.revision_id, 'rejected')}><ThumbsDown size={15} /> Decline</button><button type="button" className="review-accept" disabled={busyId === suggestion.revision_id} onClick={() => {
            try {
              const content = JSON.parse(contentDrafts[suggestion.revision_id] ?? JSON.stringify(suggestion.active_content ?? { sections: [] })) as { sections: Array<Record<string, string>> }
              void decide(suggestion.revision_id, 'accepted', content)
            } catch {
              setMessage('The lesson draft must be valid JSON before it can be published.')
            }
          }}><ThumbsUp size={15} /> {busyId === suggestion.revision_id ? 'Publishing…' : 'Publish revised lesson'}</button></div>
        </article>)}
      </section>}

      <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom<span className="brand-period">.</span></span></Link><span>Thoughtful review helps every note grow.</span><Link to="/" className="back-library"><ArrowLeft size={14} /> Back to library</Link></footer>
    </main>
  )
}

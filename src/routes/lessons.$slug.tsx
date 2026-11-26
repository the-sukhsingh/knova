import { useEffect, useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpenCheck, Check, ChevronRight, CircleHelp, Clock3, MessageSquareText, PencilLine, ThumbsDown, ThumbsUp } from 'lucide-react'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'
import { getPublishedLesson } from '#/lib/learning.data.functions'
import { submitLessonFeedback, submitLessonProposal } from '#/lib/learning.functions'
import { flushLearningEvents, initializeFlagsmith, trackLearningEvent } from '#/lib/flagsmith-client'
import { createSupabaseBrowserClient } from '#/lib/supabase/client'

export const Route = createFileRoute('/lessons/$slug')({
  loader: ({ params }) => getPublishedLesson({ data: params.slug }),
  component: LessonPage,
})

function LessonPage() {
  const lesson = Route.useLoaderData()
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizOutcome, setQuizOutcome] = useState<'understood' | 'fuzzy' | null>(null)
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [proposalKind, setProposalKind] = useState('Rewrite a section')
  const [proposal, setProposal] = useState('')
  const [proposalStatus, setProposalStatus] = useState<'idle' | 'sending' | 'submitted' | 'demo' | 'sign-in' | 'error'>('idle')
  const [experimentVariant, setExperimentVariant] = useState<string | null>(null)

  useEffect(() => {
    if (!lesson?.experiment) return
    let cancelled = false
    const loadExperiment = async () => {
      const supabase = createSupabaseBrowserClient()
      const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } }
      const client = await initializeFlagsmith(data.session?.user.id)
      if (cancelled || !client) return
      const assignment = client.getExperimentFlag('cache_invalidation_variant')
      if (assignment) setExperimentVariant(String(assignment.value || 'control'))
    }
    void loadExperiment()
    return () => { cancelled = true }
  }, [lesson])

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') void flushLearningEvents()
    }
    document.addEventListener('visibilitychange', flushWhenHidden)
    return () => document.removeEventListener('visibilitychange', flushWhenHidden)
  }, [])

  if (!lesson) {
    return <main className="site-frame"><div className="lesson-not-found"><CircleHelp size={30} /><p>This note has not made it onto the shelf yet.</p><Link to="/">Return to the library <ArrowLeft size={15} /></Link></div></main>
  }

  async function sendFeedback(value: 'up' | 'down') {
    setFeedback(value)
    setFeedbackMessage('')
    try {
      const result = await submitLessonFeedback({ data: { lessonSlug: lesson.slug, revisionId: lesson.revisionId, rating: value === 'up' ? 1 : -1 } })
      if (result.status === 'saved') setFeedbackMessage('Thanks — your response was sent to the lesson team.')
      else if (result.status === 'sign-in-required') setFeedbackMessage('Sign in to send feedback to the lesson team.')
      else if (result.status === 'not-configured') {
        window.localStorage.setItem(`commonroom-feedback:${lesson.slug}`, value)
        setFeedbackMessage('Thanks — your response is saved in this browser demo.')
      } else setFeedbackMessage(result.message)
    } catch {
      setFeedbackMessage('Your response could not be saved. Please try again.')
    }
  }

  async function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (proposal.trim().length < 12) return
    setProposalStatus('sending')
    try {
      const result = await submitLessonProposal({ data: { lessonSlug: lesson.slug, kind: proposalKind, note: proposal } })
      if (result.status === 'submitted') {
        setProposalStatus('submitted')
        setProposal('')
      } else if (result.status === 'sign-in-required') setProposalStatus('sign-in')
      else if (result.status === 'not-configured') {
        window.localStorage.setItem(`commonroom-proposal:${crypto.randomUUID()}`, JSON.stringify({ lessonSlug: lesson.slug, kind: proposalKind, note: proposal.trim(), savedAt: new Date().toISOString() }))
        setProposalStatus('demo')
        setProposal('')
      } else setProposalStatus('error')
    } catch {
      setProposalStatus('error')
    }
  }

  return (
    <main className="site-frame lesson-page">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={19} /></span><span>commonroom<span className="brand-period">.</span></span></Link>
        <nav className="main-nav" aria-label="Main navigation"><Link to="/" className="nav-active">Library</Link><a href="/#how-it-works">How it works</a><a href="/#contributors">Contributors</a><Link to="/review">Editor desk</Link><Link to="/profile">Profile</Link></nav>
        <div className="top-actions"><MobileNav /><GoogleSignInButton /></div>
      </header>

      <div className="lesson-breadcrumb"><Link to="/"><ArrowLeft size={14} /> Library</Link><ChevronRight size={13} /><span>{lesson.subject}</span><ChevronRight size={13} /><span className="breadcrumb-current">Field note</span></div>

      <div className="reader-layout">
        <article className="reader-article">
          <div className="reader-kicker"><span className="eyebrow-dot" /> FIELD NOTE 014 <span className="kicker-divider" /> {lesson.subject.toUpperCase()}</div>
          <h1 className="reader-title">{lesson.title}</h1>
          <p className="reader-deck">{lesson.summary}</p>
          <div className="reader-byline"><span className="contributor-avatar avatar-blue">{lesson.contributor.split(' ').map((name) => name[0]).join('')}</span><span>Started by <strong>{lesson.contributor}</strong><small>Reviewed by the Commonroom editors</small></span><span className="reader-time"><Clock3 size={14} /> {lesson.readMinutes} MIN READ</span></div>

          <div className="reader-illustration" aria-hidden="true">
            <div className="reader-illustration-note">THE IDEA, IN ONE PICTURE</div>
            <div className="reader-illustration-canvas">
              <div className="ri-origin"><BookOpenCheck size={25} /><span>source</span></div><div className="ri-arrow ri-arrow-one">→</div><div className="ri-copy"><i /><i /><i /></div><div className="ri-arrow ri-arrow-two">↻</div><div className="ri-copy ri-copy-green"><i /><i /><i /></div><div className="ri-result"><Check size={19} /><span>clearer<br />for the next reader</span></div>
            </div>
            <div className="reader-illustration-caption">A lesson is a shared draft. Each useful revision brings the explanation closer to the question.</div>
          </div>

          <div className="reader-prose">
            {lesson.sections.map((section, index) => {
              if (section.kind === 'heading') return <h2 key={index}>{section.text}</h2>
              if (section.kind === 'callout') return <aside className="reader-callout" key={index}><span className="callout-mark">✳</span><p>{section.text}</p></aside>
              if (section.kind === 'quiz') return <section className="quiz-card" key={index}><div className="quiz-overline"><CircleHelp size={15} /> QUICK CHECK <span>01 / 01</span></div><h3>{section.prompt}</h3>{quizOpen ? <div className="quiz-answer"><strong>One possible answer</strong><p>{section.answer}</p><div className="quiz-self-check"><button type="button" className={quizOutcome === 'understood' ? 'selected' : ''} onClick={() => { setQuizOutcome('understood'); void trackLearningEvent('comprehension_passed') }}>I can explain it now</button><button type="button" className={quizOutcome === 'fuzzy' ? 'selected' : ''} onClick={() => { setQuizOutcome('fuzzy'); void trackLearningEvent('comprehension_needs_help') }}>Still a little fuzzy</button></div>{quizOutcome && <span className="quiz-status" role="status">Thanks — this helps us improve the lesson.</span>}<button type="button" onClick={() => { setQuizOpen(false); setQuizOutcome(null) }}>Hide answer</button></div> : <button className="quiz-reveal" type="button" onClick={() => setQuizOpen(true)}>Show me one way to think about it <ArrowUpRight size={15} /></button>}</section>
              if (section.kind === 'paragraph' && index === 0 && experimentVariant === 'campus_map') return <p key={index}>Think of a campus map on your phone. The saved copy gets you around quickly, but if a classroom moves, that copy needs a freshness rule. A cache works the same way: it reuses an earlier answer until a time limit, version check, or update message tells it to refresh.</p>
              return <p key={index}>{section.text}</p>
            })}
          </div>

          <section className="sources-panel"><div className="sources-heading"><span className="mini-label">FOLLOW THE THREAD</span><strong>Sources & further reading</strong></div>{lesson.sources.map((source) => <a className="source-link" href={source.href} key={source.href} target="_blank" rel="noreferrer"><span><small>{source.type}</small><strong>{source.label}</strong></span><ArrowUpRight size={16} /></a>)}</section>
        </article>

        <aside className="reader-rail">
          <div className="rail-card experiment-card"><div className="rail-card-top"><span className="pulse-dot" /> {experimentVariant ? 'YOUR STUDY VERSION' : 'EXPERIMENT PREVIEW'} <span className="rail-flag">{experimentVariant || 'A/B'}</span></div><h2>Which explanation helps this stick?</h2><p>{experimentVariant ? `You are seeing the ${experimentVariant} explanation. A quick check helps compare learning outcomes.` : 'Connect a Flagsmith environment and configure the experiment to assign readers to a study version.'}</p><div className="experiment-meter"><span /><span /></div><div className="meter-legend"><span><i className="legend-control" /> Control</span><span><i className="legend-variant" /> Variant</span></div><div className="rail-divider" /><div className="experiment-response"><ThumbsUp size={15} /><strong>{lesson.helpfulPercent}%</strong> found this useful</div><small className="rail-footnote">Feedback is one signal; editors review every change.</small></div>
          <div className="rail-card feedback-card"><div className="rail-card-heading"><MessageSquareText size={16} /><strong>Was this note useful?</strong></div><p>Your answer helps the next learner find a clearer path.</p><div className="feedback-actions"><button type="button" className={feedback === 'up' ? 'feedback-choice chosen' : 'feedback-choice'} onClick={() => { void sendFeedback('up'); void trackLearningEvent('feedback_submitted') }} aria-pressed={feedback === 'up'}><ThumbsUp size={16} /> Yes</button><button type="button" className={feedback === 'down' ? 'feedback-choice chosen' : 'feedback-choice'} onClick={() => { void sendFeedback('down'); void trackLearningEvent('feedback_submitted') }} aria-pressed={feedback === 'down'}><ThumbsDown size={16} /> Not yet</button></div>{feedbackMessage && <div className="feedback-thanks" role="status"><Check size={14} /> {feedbackMessage}</div>}</div>
          <div className="rail-card revision-card"><div className="rail-card-heading"><PencilLine size={16} /><strong>Make a margin note</strong></div><p>Suggest a rewrite, example, or illustration. A reviewer checks every draft.</p><a href="#propose" className="revision-cta">Suggest an edit <ArrowUpRight size={15} /></a><div className="revision-history"><span>REVISION HISTORY</span><strong>{lesson.revisionCount} thoughtful edits</strong><div className="revision-dots"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div></div>
          <div className="steward-note"><span>✳</span><p><strong>Keep the sources close.</strong><br />Every note links back to where the idea came from.</p></div>
        </aside>
      </div>

      <section id="propose" className="proposal-section"><div className="proposal-intro"><div className="eyebrow"><span className="eyebrow-dot" /> THE OPEN MARGIN</div><h2>What would make<br /><em>this clearer?</em></h2><p>Leave a concrete suggestion. Your draft stays private until an editor reviews it.</p><div className="proposal-note"><span>✳</span> Good edits make one idea easier to understand.</div></div><form className="proposal-form" onSubmit={submitProposal}><label htmlFor="proposal-kind">I’d like to</label><select id="proposal-kind" value={proposalKind} onChange={(event) => setProposalKind(event.target.value)}><option>Rewrite a section</option><option>Add an example</option><option>Suggest an illustration</option><option>Correct a source</option></select><label htmlFor="proposal-text">My suggestion</label><textarea id="proposal-text" value={proposal} onChange={(event) => setProposal(event.target.value)} placeholder="Point to the section and tell us what would help…" minLength={12} maxLength={800} required rows={5} /><div className="proposal-form-foot"><span>{proposal.length}/800 · Please keep it kind and specific.</span><button className="button-primary" type="submit" disabled={proposalStatus === 'sending'}>{proposalStatus === 'sending' ? 'Sending…' : 'Send for review'} <ArrowRight size={15} /></button></div>{proposalStatus === 'submitted' && <div className="proposal-success" role="status"><Check size={15} /> Your suggestion is in the editor review queue.</div>}{proposalStatus === 'demo' && <div className="proposal-success" role="status"><Check size={15} /> Saved in this browser demo. Connect Supabase to send it for review.</div>}{proposalStatus === 'sign-in' && <div className="proposal-hint" role="status">Sign in with Google before sending a suggestion to the review queue.</div>}{proposalStatus === 'error' && <div className="proposal-error" role="status">We couldn’t send that suggestion. Please try again.</div>}</form></section>

      <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom<span className="brand-period">.</span></span></Link><span>Made for curious minds, together.</span><Link to="/" className="back-library"><ArrowLeft size={14} /> Back to the library</Link></footer>
    </main>
  )
}

import { useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowUpRight, BookOpenCheck, Check, ChevronRight, CircleHelp, Clock3, MessageSquareText, PencilLine, ThumbsDown, ThumbsUp } from 'lucide-react'
import { getLesson } from '#/data/lessons'

export const Route = createFileRoute('/lessons/$slug')({
  loader: ({ params }) => getLesson(params.slug) ?? null,
  component: LessonPage,
})

function LessonPage() {
  const lesson = Route.useLoaderData()
  const [quizOpen, setQuizOpen] = useState(false)
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null)
  const [proposalKind, setProposalKind] = useState('Rewrite a section')
  const [proposal, setProposal] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (!lesson) {
    return <main className="site-frame"><div className="lesson-not-found"><CircleHelp size={30} /><p>This note has not made it onto the shelf yet.</p><Link to="/">Return to the library <ArrowLeft size={15} /></Link></div></main>
  }

  function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (proposal.trim().length < 12) return
    setSubmitted(true)
    setProposal('')
  }

  return (
    <main className="site-frame lesson-page">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={19} /></span><span>commonroom<span className="brand-period">.</span></span></Link>
        <nav className="main-nav" aria-label="Main navigation"><Link to="/" className="nav-active">Library</Link><a href="/#how-it-works">How it works</a><a href="/#contributors">Contributors</a></nav>
        <button className="signin-button" type="button"><span className="google-g">G</span> Sign in</button>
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
              if (section.kind === 'quiz') return <section className="quiz-card" key={index}><div className="quiz-overline"><CircleHelp size={15} /> QUICK CHECK <span>01 / 01</span></div><h3>{section.prompt}</h3>{quizOpen ? <div className="quiz-answer"><strong>One possible answer</strong><p>{section.answer}</p><button type="button" onClick={() => setQuizOpen(false)}>Hide answer</button></div> : <button className="quiz-reveal" type="button" onClick={() => setQuizOpen(true)}>Show me one way to think about it <ArrowUpRight size={15} /></button>}</section>
              return <p key={index}>{section.text}</p>
            })}
          </div>

          <section className="sources-panel"><div className="sources-heading"><span className="mini-label">FOLLOW THE THREAD</span><strong>Sources & further reading</strong></div>{lesson.sources.map((source) => <a className="source-link" href={source.href} key={source.href} target="_blank" rel="noreferrer"><span><small>{source.type}</small><strong>{source.label}</strong></span><ArrowUpRight size={16} /></a>)}</section>
        </article>

        <aside className="reader-rail">
          <div className="rail-card experiment-card"><div className="rail-card-top"><span className="pulse-dot" /> LIVE EXPERIMENT <span className="rail-flag">A/B</span></div><h2>Which explanation helps this stick?</h2><p>This lesson is part of a small study. A quick check tells us which version made the idea clearer.</p><div className="experiment-meter"><span /><span /></div><div className="meter-legend"><span><i className="legend-orange" /> Version A</span><span><i className="legend-blue" /> Version B</span></div><div className="rail-divider" /><div className="experiment-response"><ThumbsUp size={15} /><strong>{lesson.helpfulPercent}%</strong> found this useful</div><small className="rail-footnote">Feedback is one signal; editors review every change.</small></div>
          <div className="rail-card feedback-card"><div className="rail-card-heading"><MessageSquareText size={16} /><strong>Was this note useful?</strong></div><p>Your answer helps the next learner find a clearer path.</p><div className="feedback-actions"><button type="button" className={feedback === 'up' ? 'feedback-choice chosen' : 'feedback-choice'} onClick={() => setFeedback('up')} aria-pressed={feedback === 'up'}><ThumbsUp size={16} /> Yes</button><button type="button" className={feedback === 'down' ? 'feedback-choice chosen' : 'feedback-choice'} onClick={() => setFeedback('down')} aria-pressed={feedback === 'down'}><ThumbsDown size={16} /> Not yet</button></div>{feedback && <div className="feedback-thanks" role="status"><Check size={14} /> Thanks — your response is saved in this demo.</div>}</div>
          <div className="rail-card revision-card"><div className="rail-card-heading"><PencilLine size={16} /><strong>Make a margin note</strong></div><p>Suggest a rewrite, example, or illustration. A reviewer checks every draft.</p><a href="#propose" className="revision-cta">Suggest an edit <ArrowUpRight size={15} /></a><div className="revision-history"><span>REVISION HISTORY</span><strong>{lesson.revisionCount} thoughtful edits</strong><div className="revision-dots"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div></div>
          <div className="steward-note"><span>✳</span><p><strong>Keep the sources close.</strong><br />Every note links back to where the idea came from.</p></div>
        </aside>
      </div>

      <section id="propose" className="proposal-section"><div className="proposal-intro"><div className="eyebrow"><span className="eyebrow-dot" /> THE OPEN MARGIN</div><h2>What would make<br /><em>this clearer?</em></h2><p>Leave a concrete suggestion. Your draft stays private until an editor reviews it.</p><div className="proposal-note"><span>✳</span> Good edits make one idea easier to understand.</div></div><form className="proposal-form" onSubmit={submitProposal}><label htmlFor="proposal-kind">I’d like to</label><select id="proposal-kind" value={proposalKind} onChange={(event) => setProposalKind(event.target.value)}><option>Rewrite a section</option><option>Add an example</option><option>Suggest an illustration</option><option>Correct a source</option></select><label htmlFor="proposal-text">My suggestion</label><textarea id="proposal-text" value={proposal} onChange={(event) => setProposal(event.target.value)} placeholder="Point to the section and tell us what would help…" minLength={12} required rows={5} /><div className="proposal-form-foot"><span>{proposal.length}/800 · Please keep it kind and specific.</span><button className="button-primary" type="submit">Send for review <ArrowRight size={15} /></button></div>{submitted && <div className="proposal-success" role="status"><Check size={15} /> Draft received in this demo. Sign-in and review queue connect in the next build step.</div>}</form></section>

      <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom<span className="brand-period">.</span></span></Link><span>Made for curious minds, together.</span><Link to="/" className="back-library"><ArrowLeft size={14} /> Back to the library</Link></footer>
    </main>
  )
}

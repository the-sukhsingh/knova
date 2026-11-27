import { useEffect, useState, type FormEvent } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpenCheck, Check, ChevronRight, CircleHelp, Clock3, PencilLine, ThumbsDown, ThumbsUp } from 'lucide-react'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'
import { getPublishedLesson, getPublishedLessons } from '#/lib/learning.data.functions'
import { submitLessonFeedback, submitLessonProposal } from '#/lib/learning.functions'
import { flushLearningEvents, initializeFlagsmith, trackLearningEvent } from '#/lib/flagsmith-client'
import { createSupabaseBrowserClient } from '#/lib/supabase/client'
import { validateLibrarySearch } from '#/lib/library-search'
import type { Lesson } from '#/data/lessons'
import '../tensorium-design.css'
import workspaceCss from '../tensorium/workspace.css?url'
import { ALL_UP_CHAPTERS } from '../tensorium/lib/content-service'
import { DocumentCompiler } from '../tensorium/lib/document-compiler'

export const Route = createFileRoute('/lessons/$slug')({
  validateSearch: validateLibrarySearch,
  loader: async ({ params }) => {
    const [lesson, { lessons }] = await Promise.all([
      getPublishedLesson({ data: params.slug }),
      getPublishedLessons(),
    ])
    const subject = lessons.find((item) => item.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-') === params.slug)?.subject
    return { lesson, subject, lessons: subject ? lessons.filter((item) => item.subject === subject) : [] }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.lesson ? `${loaderData.lesson.title} | Commonroom` : loaderData?.subject ? `${loaderData.subject} | Commonroom` : 'Lesson unavailable | Commonroom' }],
    links: [{ rel: 'stylesheet', href: workspaceCss }],
  }),
  component: LessonPage,
})

function LessonPage() {
  const { lesson, subject, lessons } = Route.useLoaderData()
  const librarySearch = Route.useSearch()
  if (!lesson && subject) return <SubjectOverview subject={subject} chapters={lessons} />
  if (!lesson) {
    return <main className="site-frame"><div className="lesson-not-found"><CircleHelp size={30} /><h1>This lesson is unavailable</h1><Link to="/" search={librarySearch} hash="library"><ArrowLeft size={15} /> Back to the library</Link></div></main>
  }
  return <LessonReader key={lesson.slug} lesson={lesson} />
}

function SubjectOverview({ subject, chapters }: { subject: string; chapters: Lesson[] }) {
  const sectionCount = chapters.reduce((total, chapter) => total + chapter.sections.filter((section) => section.kind === 'heading').length, 0)
  const readingMinutes = chapters.reduce((total, chapter) => total + chapter.readMinutes, 0)
  const featuredChapter = chapters[0]
  return (
    <div className="subject-page lesson-design">
      <header className="topbar commonroom-header subject-topbar">
        <Link to="/" hash="library" className="brand" aria-label="Commonroom home"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom</span></Link>
        <nav className="main-nav" aria-label="Main navigation"><Link to="/" hash="library" className="nav-active">Library</Link><Link to="/review">Editor desk</Link><Link to="/profile">Profile</Link></nav>
        <div className="top-actions"><MobileNav /><GoogleSignInButton /></div>
      </header>
      <div className="subject-workspace">
        <aside className="subject-explorer" aria-label="Subject explorer">
          <Link className="explorer-back" to="/" hash="library"><ArrowLeft size={15} /> Library</Link>
          <div className="explorer-course"><span className="explorer-course-mark"><BookOpenCheck size={16} /></span><div><small>COURSE</small><strong>{subject}</strong></div></div>
          <p className="explorer-label">COURSE CONTENTS <span>{chapters.length}</span></p>
          <nav aria-label="Chapters in this subject">{chapters.map((chapter, index) => <a key={chapter.slug} href={`#chapter-${chapter.slug}`}><span>{String(index + 1).padStart(2, '0')}</span><span className="explorer-chapter-title">{chapter.title}</span></a>)}</nav>
        </aside>
        <div className="subject-content">
          <div className="subject-breadcrumb"><Link to="/" hash="library">Library</Link><ChevronRight size={14} /><span>{subject}</span></div>
          <section className="course-mast" aria-labelledby="subject-title">
            <div className="course-mast-copy">
              <p className="course-overline">LEARNING PATH <span>·</span> {chapters.length} CHAPTERS</p>
              <h1 id="subject-title">{subject}</h1>
              <p>Build a clear foundation, one chapter at a time. Read the explanations, explore the diagrams, and help improve what comes next.</p>
              <div className="course-facts"><span><BookOpenCheck size={15} /> {sectionCount} key ideas</span><span><Clock3 size={15} /> {readingMinutes} min of reading</span></div>
            </div>
            <div className="course-mast-art" aria-hidden="true">
              <div className="course-art-grid" />
              <div className="course-art-chip"><span>{subject.split(/\s+/).map((word) => word[0]).join('').slice(0, 3).toUpperCase()}</span><i /><i /><i /></div>
              <div className="course-art-node node-one" /><div className="course-art-node node-two" /><div className="course-art-node node-three" />
              <span className="course-art-label label-one">IDEAS</span><span className="course-art-label label-two">SYSTEMS</span>
            </div>
            <div className="course-start-row">
              <div><span>Start learning</span><strong>{featuredChapter?.title ?? 'Explore the course'}</strong></div>
              {featuredChapter && <Link to="/lessons/$slug" params={{ slug: featuredChapter.slug }} className="course-start-button">Begin chapter <ArrowRight size={16} /></Link>}
            </div>
          </section>

          <section className="course-curriculum" aria-labelledby="curriculum-title">
            <div className="curriculum-heading"><div><p>YOUR STUDY PATH</p><h2 id="curriculum-title">Course contents</h2></div><span>{chapters.length} chapters <i>·</i> {readingMinutes} min</span></div>
            <div className="chapter-list" aria-label={`${subject} chapters`}>
            {chapters.map((chapter, index) => {
              const sections = chapter.sections.filter((section): section is Extract<typeof section, { kind: 'heading' }> => section.kind === 'heading')
              return <article className="chapter-card" id={`chapter-${chapter.slug}`} key={chapter.slug}><div className="chapter-number">{String(index + 1).padStart(2, '0')}</div><div className="chapter-card-body"><p className="chapter-meta">CHAPTER {String(index + 1).padStart(2, '0')} <span>·</span> {chapter.readMinutes} MIN</p><h3>{chapter.title}</h3><p className="chapter-summary">{chapter.summary}</p>{sections.length > 0 && <div className="chapter-sections"><span>Key ideas</span><ul>{sections.map((section, sectionIndex) => <li key={sectionIndex}>{section.text}</li>)}</ul></div>}</div><Link className="chapter-open" to="/lessons/$slug" params={{ slug: chapter.slug }} aria-label={`Open ${chapter.title}` }><ArrowRight size={17} /></Link></article>
            })}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

function LessonReader({ lesson }: { lesson: Lesson }) {
  const librarySearch = Route.useSearch()
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [feedbackPending, setFeedbackPending] = useState(false)
  const [feedbackNeedsSignIn, setFeedbackNeedsSignIn] = useState(false)
  const [proposalKind, setProposalKind] = useState('Rewrite a section')
  const [proposal, setProposal] = useState('')
  const [proposalStatus, setProposalStatus] = useState<'idle' | 'sending' | 'submitted' | 'demo' | 'sign-in' | 'invalid' | 'error'>('idle')
  const [experimentVariant, setExperimentVariant] = useState<string | null>(null)
  const draftKey = `commonroom-draft:${lesson.slug}`

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(draftKey)
      if (!saved) return
      const draft = JSON.parse(saved)
      if (typeof draft.note === 'string' && typeof draft.kind === 'string') {
        setProposal(draft.note)
        setProposalKind(draft.kind)
      }
    } catch {
      // Storage is optional on browsers that block it.
    }
  }, [draftKey])

  function updateDraft(kind: string, note: string) {
    setProposalKind(kind)
    setProposal(note)
    try {
      if (note) window.sessionStorage.setItem(draftKey, JSON.stringify({ kind, note }))
      else window.sessionStorage.removeItem(draftKey)
    } catch {
      // The draft remains editable even when storage is unavailable.
    }
  }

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

  const firstQuizIndex = lesson.sections.findIndex((section) => section.kind === 'quiz')
  const readingMinutes = Math.max(1, Math.round(lesson.readMinutes))
  const fullChapter = ALL_UP_CHAPTERS.find((chapter) => chapter.slug === lesson.slug)

  async function sendFeedback(value: 'up' | 'down') {
    setFeedbackPending(true)
    setFeedbackNeedsSignIn(false)
    setFeedbackMessage('')
    try {
      const result = await submitLessonFeedback({ data: { lessonSlug: lesson.slug, revisionId: lesson.revisionId, rating: value === 'up' ? 1 : -1 } })
      if (result.status === 'saved') {
        setFeedback(value)
        setFeedbackMessage('Thanks for sharing your feedback.')
        void trackLearningEvent('feedback_submitted')
      } else if (result.status === 'sign-in-required') {
        setFeedbackNeedsSignIn(true)
        setFeedbackMessage('Sign in with Google to send feedback.')
      } else if (result.status === 'not-configured') {
        window.localStorage.setItem(`commonroom-feedback:${lesson.slug}`, value)
        setFeedback(value)
        setFeedbackMessage('Feedback saved in this browser.')
      } else setFeedbackMessage(result.message)
    } catch {
      setFeedbackMessage('Your response could not be saved. Please try again.')
    } finally {
      setFeedbackPending(false)
    }
  }

  async function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (proposal.trim().length < 12) {
      setProposalStatus('invalid')
      return
    }
    setProposalStatus('sending')
    try {
      const result = await submitLessonProposal({ data: { lessonSlug: lesson.slug, kind: proposalKind, note: proposal } })
      if (result.status === 'submitted') {
        setProposalStatus('submitted')
        updateDraft(proposalKind, '')
      } else if (result.status === 'sign-in-required') setProposalStatus('sign-in')
      else if (result.status === 'not-configured') {
        window.localStorage.setItem(`commonroom-proposal:${crypto.randomUUID()}`, JSON.stringify({ lessonSlug: lesson.slug, kind: proposalKind, note: proposal.trim(), savedAt: new Date().toISOString() }))
        setProposalStatus('demo')
        updateDraft(proposalKind, '')
      } else setProposalStatus('error')
    } catch {
      setProposalStatus('error')
    }
  }

  return (
    <main className="site-frame lesson-page lesson-design">
      <header className="topbar commonroom-header">
        <Link to="/" search={librarySearch} hash="library" className="brand" aria-label="Commonroom home"><span className="brand-mark"><BookOpenCheck size={17} strokeWidth={1.8} /></span><span>commonroom</span></Link>
        <nav className="main-nav" aria-label="Main navigation"><Link to="/" search={librarySearch} hash="library" className="nav-active">Library</Link><Link to="/review">Editor desk</Link><Link to="/profile">Profile</Link></nav>
        <div className="top-actions"><MobileNav librarySearch={librarySearch} /><GoogleSignInButton /></div>
      </header>

      <div className="lesson-breadcrumb"><Link to="/" search={librarySearch} hash="library"><ArrowLeft size={14} aria-hidden="true" /> Back to library</Link><ChevronRight size={13} aria-hidden="true" /><span>{lesson.subject}</span></div>

      <div className="reader-layout">
        <article className="reader-article">
          <h1 className="reader-title">{lesson.title}</h1>
          <p className="reader-deck">{lesson.summary}</p>
          <div className="reader-byline"><span className="contributor-avatar avatar-blue" aria-hidden="true">{lesson.contributor.split(' ').map((name) => name[0]).join('')}</span><span className="reader-author">By <strong>{lesson.contributor}</strong><small>Reviewed by Commonroom editors</small></span><span className="reader-time"><Clock3 size={15} aria-hidden="true" /> {readingMinutes} min read</span></div>

          <nav className="lesson-jumps" aria-label="Lesson shortcuts">
            {lesson.sections.some((section) => section.kind === 'quiz') && <a href="#quick-check">Quick check</a>}
            {lesson.sources.length > 0 && <a href="#sources">Sources</a>}
            <a href="#propose">Suggest an edit</a>
          </nav>

          {fullChapter ? (
            <div className="ws-lesson">
              <div className="ws-frame">
                <div className="ws-reader">
                  <DocumentCompiler
                    source={fullChapter.source}
                    decoders={fullChapter.decoders}
                    chapterTitle={fullChapter.title}
                    showFormulas={true}
                    highlightCode={true}
                  />
                </div>
              </div>
            </div>
          ) : (
          <div className="reader-prose">
            {lesson.sections.map((section, index) => {
              if (section.kind === 'heading') return <h2 key={index}>{section.text}</h2>
              if (section.kind === 'callout') return <aside className="reader-callout" key={index}><span className="callout-mark">✳</span><p>{section.text}</p></aside>
              if (section.kind === 'quiz') return <QuickCheck key={index} id={index === firstQuizIndex ? 'quick-check' : undefined} prompt={section.prompt} answer={section.answer} />
              if (section.kind === 'paragraph' && index === 0 && experimentVariant === 'campus_map') return <p key={index}>Think of a campus map on your phone. The saved copy gets you around quickly, but if a classroom moves, that copy needs a freshness rule. A cache works the same way: it reuses an earlier answer until a time limit, version check, or update message tells it to refresh.</p>
              return <p key={index}>{section.text}</p>
            })}
          </div>
          )}

          {lesson.sources.length > 0 && (
            <section id="sources" className="sources-panel" aria-labelledby="sources-title" tabIndex={-1}>
              <h2 id="sources-title">Sources and further reading</h2>
              {lesson.sources.map((source) => (
                <a className="source-link" href={source.href} key={source.href} target="_blank" rel="noreferrer">
                  <span><small>{source.type}</small><strong>{source.label}</strong><span className="sr-only"> (opens in a new tab)</span></span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ))}
            </section>
          )}

          <section className="rail-card reader-feedback" aria-labelledby="feedback-heading">
            <h2 id="feedback-heading">Was this lesson useful?</h2>
            <div className="feedback-actions">
              <button type="button" className="feedback-choice" onClick={() => void sendFeedback('up')} disabled={feedbackPending} aria-pressed={feedback === 'up'}><ThumbsUp size={16} aria-hidden="true" /> Yes</button>
              <button type="button" className="feedback-choice" onClick={() => void sendFeedback('down')} disabled={feedbackPending} aria-pressed={feedback === 'down'}><ThumbsDown size={16} aria-hidden="true" /> Not yet</button>
            </div>
            <div className="reader-feedback-status" role="status">{feedbackPending ? 'Saving feedback…' : feedbackMessage}</div>
            {feedbackNeedsSignIn && <GoogleSignInButton />}
          </section>
        </article>

        <aside className="reader-rail" aria-label="About this lesson">
          <div className="rail-card revision-card">
            <div className="rail-card-heading"><PencilLine size={16} aria-hidden="true" /><strong>Help improve this lesson</strong></div>
            <p>Suggest a clearer explanation, a new example, or a source correction.</p>
            <a href="#propose" className="revision-cta">Suggest an edit <ArrowRight size={15} aria-hidden="true" /></a>
          </div>
          {experimentVariant && (
            <details className="rail-card reader-experiment">
              <summary>About this lesson version</summary>
              <p>You’re reading one version of an explanation. Quick check responses help compare how well the versions teach the concept.</p>
            </details>
          )}
        </aside>
      </div>

      <section id="propose" className="proposal-section" aria-labelledby="proposal-title" tabIndex={-1}>
        <div className="proposal-intro">
          <h2 id="proposal-title">Suggest an edit</h2>
          <p>Tell the editors which part to change and how you’d make it clearer.</p>
        </div>
        <form className="proposal-form" onSubmit={submitProposal}>
          <label htmlFor="proposal-kind">Type of edit</label>
          <select id="proposal-kind" value={proposalKind} disabled={proposalStatus === 'sending'} onChange={(event) => updateDraft(event.target.value, proposal)}>
            <option>Rewrite a section</option>
            <option>Add an example</option>
            <option>Suggest an illustration</option>
            <option>Correct a source</option>
          </select>
          <label htmlFor="proposal-text">What would you change?</label>
          <textarea id="proposal-text" value={proposal} readOnly={proposalStatus === 'sending'} onChange={(event) => {
            updateDraft(proposalKind, event.target.value)
            if (proposalStatus === 'invalid') setProposalStatus('idle')
          }} minLength={12} maxLength={800} required rows={5} aria-invalid={proposalStatus === 'invalid' || undefined} aria-describedby={proposalStatus === 'invalid' ? 'proposal-length proposal-invalid' : 'proposal-length'} />
          <div className="proposal-form-foot">
            <span id="proposal-length">{proposal.length}/800 characters</span>
            <button className="button-primary" type="submit" disabled={proposalStatus === 'sending'}>{proposalStatus === 'sending' ? 'Sending…' : 'Send for review'} <ArrowRight size={15} aria-hidden="true" /></button>
          </div>
          {proposalStatus === 'submitted' && <p className="proposal-success" role="status"><Check size={15} aria-hidden="true" /> Your suggestion is in the editor review queue.</p>}
          {proposalStatus === 'demo' && <p className="proposal-success" role="status"><Check size={15} aria-hidden="true" /> Suggestion saved in this browser.</p>}
          {proposalStatus === 'sign-in' && <div className="proposal-hint"><p role="status">Sign in with Google, then send your suggestion for review.</p><GoogleSignInButton /></div>}
          {proposalStatus === 'invalid' && <p id="proposal-invalid" className="proposal-error" role="alert">Write at least 12 characters, excluding spaces at the start and end.</p>}
          {proposalStatus === 'error' && <p className="proposal-error" role="status">We couldn’t send your suggestion. Please try again.</p>}
        </form>
      </section>

      <nav className="lesson-continue" aria-label="Continue learning">
        <Link to="/" search={librarySearch} hash="library" className="button-secondary"><ArrowLeft size={16} aria-hidden="true" /> Back to your results</Link>
        <Link to="/" search={{ subject: lesson.subject, q: undefined }} hash="library" className="button-primary">More in {lesson.subject} <ArrowRight size={16} aria-hidden="true" /></Link>
      </nav>

      <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom<span className="brand-period">.</span></span></Link><span>Made for curious minds, together.</span><Link to="/" search={librarySearch} hash="library" className="back-library"><ArrowLeft size={14} aria-hidden="true" /> Back to the library</Link></footer>
    </main>
  )
}

function QuickCheck({ id, prompt, answer }: { id?: string; prompt: string; answer: string }) {
  const [outcome, setOutcome] = useState<'understood' | 'fuzzy' | null>(null)

  function recordOutcome(value: 'understood' | 'fuzzy') {
    setOutcome(value)
    void trackLearningEvent(value === 'understood' ? 'comprehension_passed' : 'comprehension_needs_help')
  }

  return (
    <section className="quiz-card" id={id} tabIndex={id ? -1 : undefined}>
      <div className="quiz-overline"><CircleHelp size={15} aria-hidden="true" /> Quick check</div>
      <h2>{prompt}</h2>
      <details className="quiz-disclosure">
        <summary><span className="quiz-show-label">Show answer</span><span className="quiz-hide-label">Hide answer</span></summary>
        <p>{answer}</p>
        <div className="feedback-actions" role="group" aria-label="How clear is this explanation?">
          <button type="button" className="feedback-choice" aria-pressed={outcome === 'understood'} onClick={() => recordOutcome('understood')}>I can explain it</button>
          <button type="button" className="feedback-choice" aria-pressed={outcome === 'fuzzy'} onClick={() => recordOutcome('fuzzy')}>Still unclear</button>
        </div>
        {outcome && <p role="status">Thanks for checking your understanding.</p>}
      </details>
    </section>
  )
}

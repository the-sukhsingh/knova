import { useEffect, useRef, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck, Cpu, Database, GitPullRequest, Globe, MessageSquare, Network, Search } from 'lucide-react'
import { getContributorLeaderboard, getPublishedLessons } from '#/lib/learning.data.functions'
import type { Lesson } from '#/data/lessons'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'
import { validateLibrarySearch, type LibrarySearch } from '#/lib/library-search'
import '../homepage.css'
import { readReadingHistory, READING_HISTORY_KEY, COMPLETED_CHAPTERS_KEY } from '../lib/reading-history'

export const Route = createFileRoute('/')({
  validateSearch: validateLibrarySearch,
  loader: async () => {
    const [{ lessons }, leaderboard] = await Promise.all([getPublishedLessons(), getContributorLeaderboard()])
    return { lessons, leaderboard }
  },
  component: Home,
})

function Home() {
  const { lessons, leaderboard } = Route.useLoaderData()
  const librarySearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const searchInput = useRef<HTMLInputElement>(null)
  const { subject: activeSubject, q: search = '' } = librarySearch
  function updateLibrarySearch(next: LibrarySearch) {
    void navigate({ search: next, replace: true, resetScroll: false, hash: true, hashScrollIntoView: false })
  }
  const subjects = [...new Set(lessons.map((lesson) => lesson.subject))].sort()
  const query = search.trim().toLowerCase()
  const visibleLessons = lessons.filter((lesson) =>
    (!activeSubject || lesson.subject === activeSubject) &&
    `${lesson.title} ${lesson.subject} ${lesson.summary}`.toLowerCase().includes(query),
  )
  const visibleSubjects = [...new Set(visibleLessons.map((lesson) => lesson.subject))]

  return (
    <div id="top" className="home-page">
      <header className="topbar site-frame commonroom-header">
        <Link to="/" className="brand" aria-label="Commonroom home">
          <span className="brand-mark"><BookOpenCheck size={17} strokeWidth={1.8} /></span>
          <span>commonroom</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#library">Library</a>
          <a href="#how-it-works">About</a>
          <a href="#contributors">Contributors</a>
          <Link to="/review">Editor desk</Link>
          <Link to="/admin">Admin</Link>
        </nav>
        <div className="top-actions">
          <MobileNav />
          <GoogleSignInButton />
        </div>
      </header>

      <main>
        <section className="home-hero" aria-labelledby="home-title">
          <div className="site-frame home-hero-layout">
            <div className="home-hero-copy">
              <h1 id="home-title" className="hero-stagger-1">A clearer way<br />to <span>understand.</span></h1>
              <p className="home-intro hero-stagger-2">Explore your subject, one chapter at a time. Learn from sourced explanations and help make them clearer for the next student.</p>
              <div className="home-hero-actions hero-stagger-3">
                <a className="button-primary" href="#library">
                  <span>Find your subject</span>
                  <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                </a>
                <a className="home-about-link" href="#how-it-works">How it works</a>
              </div>
              <p className="home-reading-note hero-stagger-3">Read without an account. Sign in when you want to contribute.</p>
            </div>
            {subjects.length > 0 && <aside className="home-course-preview hero-stagger-2" aria-label="Available subjects">
              <div className="home-preview-heading">
                <span>On the bookshelf</span>
                <span className="home-preview-count">{subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}</span>
              </div>
              <div className="home-preview-list">
                {subjects.slice(0, 3).map((subject, index) => {
                  const count = lessons.filter((lesson) => lesson.subject === subject).length
                  const SubjectIcon = subjectIcons.get(subject) ?? BookOpen
                  return <Link key={subject} to="/lessons/$slug" params={{ slug: subject.toLowerCase().replace(/[^a-z0-9]+/g, '-') }} className="home-preview-course">
                    <span className="home-course-icon" aria-hidden="true"><SubjectIcon size={15} strokeWidth={1.6} /></span>
                    <span className="home-course-info">
                      <strong>{subject}</strong>
                      <small>{count} {count === 1 ? 'chapter' : 'chapters'}</small>
                    </span>
                    <span className="home-course-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <ArrowUpRight className="home-course-arrow" size={15} strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                })}
              </div>
              <a className="home-preview-all" href="#library">
                <span>View the library</span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </a>
            </aside>}
          </div>
        </section>

        <ContinueReading lessons={lessons} />

        <section id="library" className="site-frame home-library" aria-labelledby="library-title" tabIndex={-1}>
          <div className="home-library-heading">
            <div>
              <h2 id="library-title">What are you studying?</h2>
              <p className="library-results" role="status">
                <span>{visibleSubjects.length} {visibleSubjects.length === 1 ? 'subject' : 'subjects'}</span>
                <span aria-hidden="true">,</span>
                <span>{visibleLessons.length} {visibleLessons.length === 1 ? 'chapter' : 'chapters'}{query ? ' matching your search' : ' to explore'}</span>
              </p>
            </div>
            <label className="library-search">
              <Search size={16} strokeWidth={1.75} aria-hidden="true" />
              <input ref={searchInput} type="search" aria-label="Search subjects and chapters" placeholder="Search subjects or chapters" value={search} onChange={(event) => updateLibrarySearch({ ...librarySearch, q: event.target.value || undefined })} />
            </label>
          </div>

          <div className="subject-filters" role="group" aria-label="Filter by subject">
            <button type="button" aria-pressed={activeSubject === undefined} onClick={() => updateLibrarySearch({ ...librarySearch, subject: undefined })}>All subjects</button>
            {subjects.map((subject) => (
              <button key={subject} type="button" aria-pressed={activeSubject === subject} onClick={() => updateLibrarySearch({ ...librarySearch, subject })}>{subject}</button>
            ))}
          </div>

          <ul className="lesson-index">
            {visibleSubjects.map((subject) => {
              const subjectLessons = lessons.filter((lesson) => lesson.subject === subject)
              return <SubjectRow key={subject} subject={subject} lessons={subjectLessons} />
            })}
          </ul>
          {visibleLessons.length === 0 && (
            <div className="library-no-results">
              <p>No subjects or chapters match your search.</p>
              <button type="button" className="button-secondary" onClick={() => {
                updateLibrarySearch({ subject: undefined, q: undefined })
                searchInput.current?.focus()
              }}>Clear filters</button>
            </div>
          )}
        </section>

        <div className="site-frame home-community">
          <section id="how-it-works" aria-labelledby="workflow-title">
            <h2 id="workflow-title">How it works</h2>
            <ol className="study-steps">
              <li>
                <span className="study-step-badge" aria-hidden="true"><BookOpen size={16} strokeWidth={1.75} /></span>
                <div><strong>Read a lesson</strong><p>Follow the sources and try a quick check.</p></div>
              </li>
              <li>
                <span className="study-step-badge" aria-hidden="true"><MessageSquare size={16} strokeWidth={1.75} /></span>
                <div><strong>Share feedback</strong><p>Tell us whether the explanation helped.</p></div>
              </li>
              <li>
                <span className="study-step-badge" aria-hidden="true"><GitPullRequest size={16} strokeWidth={1.75} /></span>
                <div><strong>Suggest an edit</strong><p>Propose a rewrite, example, or illustration for editors to review.</p></div>
              </li>
            </ol>
          </section>
          <section id="contributors" aria-labelledby="contributors-title">
            <h2 id="contributors-title">This week’s contributors</h2>
            {leaderboard.length === 0 ? <p className="library-empty">Accepted suggestions and completed reviews will show up here.</p> : (
              <ol className="contributor-list">
                {leaderboard.map((entry) => (
                  <li className="contributor-row" key={`${entry.rank_position}-${entry.display_name}`}>
                    <span className="rank">#{entry.rank_position}</span>
                    {entry.avatar_url && <img className="contributor-avatar" src={entry.avatar_url} alt="" />}
                    <span className="contributor-name">{entry.display_name}<small>{entry.accepted_suggestions} accepted, {entry.reviews_completed} reviewed</small></span>
                    <span className="contributor-score">{entry.points} pts</span>
                  </li>
                ))}
              </ol>
            )}
            <Link className="home-text-link" to="/review">
              <span>Visit the editor desk</span>
              <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </section>
        </div>
      </main>

      <footer className="site-frame footer"><span>Commonroom</span><a href="#top">Back to top</a></footer>
    </div>
  )
}

function ContinueReading({ lessons }: { lessons: Lesson[] }) {
  const [saved, setSaved] = useState<ReturnType<typeof readReadingHistory>>(null)
  useEffect(() => {
    const refresh = () => setSaved(readReadingHistory())
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === READING_HISTORY_KEY || event.key === COMPLETED_CHAPTERS_KEY) refresh()
    }
    refresh()
    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', refresh)
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener('pageshow', refresh) }
  }, [])
  const lesson = saved && lessons.find((item) => item.slug === saved.history.slug)
  if (!saved || !lesson) return null
  const ids = [...new Set(saved.history.courseIds)]
  const complete = ids.filter((id) => saved.completedIds.includes(id)).length
  const read = saved.completedIds.includes(saved.history.chapterId)
  return <section className="site-frame home-resume" aria-labelledby="resume-title">
    <div className="home-resume-copy">
      <p className="home-kicker" id="resume-title">{read ? 'Your last chapter' : 'Continue reading'}</p>
      <Link to="/lessons/$slug" params={{ slug: lesson.slug }} className="home-resume-title">{lesson.title}</Link>
      <span>{lesson.subject} · {lesson.readMinutes} min read</span>
    </div>
    <div className="home-resume-progress">
      <span>{complete} of {ids.length} chapters read</span>
      <progress value={complete} max={ids.length || 1} aria-label={`Reading progress in ${lesson.subject}`} />
      <small>Saved on this device</small>
    </div>
    <Link className="button-primary" to="/lessons/$slug" params={{ slug: lesson.slug }}>{read ? 'Review chapter' : 'Continue'}<ArrowRight size={14} aria-hidden="true" /></Link>
    <button type="button" className="home-resume-dismiss" aria-label="Dismiss reading history" onClick={() => { try { localStorage.removeItem(READING_HISTORY_KEY) } catch {} setSaved(null) }}>Dismiss</button>
  </section>
}

const subjectIcons = new Map<string, typeof BookOpen>([
  ['Web systems', Globe],
  ['Databases', Database],
  ['Distributed systems', Network],
  ['Advanced Microprocessor', Cpu],
])

const subjectDescriptions: Record<string, string> = {
  'Advanced Microprocessor': 'From processor architecture and assembly to memory, interrupts, and peripheral interfaces.',
  'Web systems': 'Understand how browsers, servers, and caches work together to deliver the web.',
  Databases: 'Explore how data is stored, indexed, and retrieved—and the trade-offs behind each choice.',
  'Distributed systems': 'Make sense of replicas, consistency, and coordination across machines.',
}

function SubjectRow({ subject, lessons }: { subject: string; lessons: Lesson[] }) {
  const SubjectIcon = subjectIcons.get(subject) ?? BookOpen
  const lessonCount = lessons.length
  const estimatedMinutes = lessons.reduce((total, lesson) => total + lesson.readMinutes, 0)
  return (
    <li>
      <Link to="/lessons/$slug" params={{ slug: subject.toLowerCase().replace(/[^a-z0-9]+/g, '-') }} className="lesson-index-link subject-index-link">
        <span className="lesson-index-subject"><SubjectIcon size={15} absoluteStrokeWidth strokeWidth={1.5} aria-hidden="true" />{subject}</span>
        <div className="lesson-index-title">
          <h3>{subject}</h3>
          <p>{subjectDescriptions[subject] ?? `Explore the core ideas in ${subject.toLowerCase()}, with sources and examples along the way.`}</p>
        </div>
        <div className="lesson-index-footer">
          <span className="lesson-index-meta"><BookOpen size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /> {lessonCount} {lessonCount === 1 ? 'chapter' : 'chapters'} · {estimatedMinutes} min</span>
          <span className="lesson-index-arrow" aria-hidden="true"><ArrowUpRight size={16} absoluteStrokeWidth /></span>
        </div>
      </Link>
    </li>
  )
}

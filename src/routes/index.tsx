import { useRef } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck, Cpu, Database, GitPullRequest, Globe, MessageSquare, Network, Search } from 'lucide-react'
import { getContributorLeaderboard, getPublishedLessons } from '#/lib/learning.data.functions'
import type { Lesson } from '#/data/lessons'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'
import { validateLibrarySearch, type LibrarySearch } from '#/lib/library-search'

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
  const featuredLesson = lessons[0]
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

  return (
    <div id="top">
      <header className="topbar site-frame commonroom-header">
        <Link to="/" className="brand" aria-label="Commonroom home">
          <span className="brand-mark"><BookOpenCheck size={17} strokeWidth={1.8} /></span>
          <span>commonroom</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#library">Library</a>
          <a href="#how-it-works">About</a>
          <a href="#contributors">People</a>
          <Link to="/review">Editor desk</Link>
          <Link to="/profile">Profile</Link>
        </nav>
        <div className="top-actions">
          <MobileNav />
          <GoogleSignInButton />
        </div>
      </header>

      <main>
        <section className="home-hero" aria-labelledby="home-title">
          <div className="site-frame home-hero-layout" data-featured={Boolean(featuredLesson)}>
            <div className="home-hero-copy">
              <p className="home-kicker">An open study library</p>
              <h1 id="home-title">Understand the idea.<br /><span>Improve the explanation.</span></h1>
              <p className="home-intro">Short, sourced lessons for what you’re studying. Read one, share what could be clearer, and help the next student.</p>
              <div className="home-hero-actions">
                <a className="button-primary" href="#library">Explore the library <ArrowRight size={16} absoluteStrokeWidth aria-hidden="true" /></a>
              </div>
            </div>
            {featuredLesson && (
              <Link className="featured-lesson" to="/lessons/$slug" params={{ slug: featuredLesson.slug }}>
                <span className="featured-lesson-label">Start with a lesson</span>
                <h2>{featuredLesson.title}</h2>
                <p>{featuredLesson.summary}</p>
                <span className="featured-lesson-footer">
                  <span>{featuredLesson.subject} <span aria-hidden="true">·</span> {featuredLesson.readMinutes} min read</span>
                  <span className="featured-lesson-action">Read lesson <ArrowRight size={15} absoluteStrokeWidth aria-hidden="true" /></span>
                </span>
              </Link>
            )}
          </div>
        </section>

        <section id="library" className="site-frame home-library" aria-labelledby="library-title" tabIndex={-1}>
          <div className="home-library-heading">
            <div><p className="home-kicker">Find your next idea</p><h2 id="library-title">Browse lessons</h2></div>
            <label className="library-search">
              <Search size={17} aria-hidden="true" />
              <input ref={searchInput} type="search" aria-label="Search lessons" placeholder="Search lessons" value={search} onChange={(event) => updateLibrarySearch({ ...librarySearch, q: event.target.value || undefined })} />
            </label>
          </div>

          <div className="subject-filters" role="group" aria-label="Filter by subject">
            <button type="button" aria-pressed={activeSubject === undefined} onClick={() => updateLibrarySearch({ ...librarySearch, subject: undefined })}>All subjects</button>
            {subjects.map((subject) => (
              <button key={subject} type="button" aria-pressed={activeSubject === subject} onClick={() => updateLibrarySearch({ ...librarySearch, subject })}>{subject}</button>
            ))}
          </div>
          <p className="library-results" role="status">{visibleLessons.length} {visibleLessons.length === 1 ? 'lesson' : 'lessons'}</p>

          <ul className="lesson-index">
            {Array.from(new Set(visibleLessons.map((lesson) => lesson.subject))).map((subject) => {
              const subjectLessons = visibleLessons.filter((lesson) => lesson.subject === subject)
              return <SubjectRow key={subject} subject={subject} lessons={subjectLessons} />
            })}
          </ul>
          {visibleLessons.length === 0 && (
            <div className="library-no-results">
              <p>No lessons match your filters.</p>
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
              <li><BookOpen size={18} aria-hidden="true" /><div><strong>Read a lesson</strong><p>Follow the sources and try a quick check.</p></div></li>
              <li><MessageSquare size={18} aria-hidden="true" /><div><strong>Share feedback</strong><p>Tell us whether the explanation helped.</p></div></li>
              <li><GitPullRequest size={18} aria-hidden="true" /><div><strong>Suggest an edit</strong><p>Propose a rewrite, example, or illustration for editors to review.</p></div></li>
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
                    <span className="contributor-name">{entry.display_name}<small>{entry.accepted_suggestions} accepted · {entry.reviews_completed} reviewed</small></span>
                    <span className="contributor-score">{entry.points} pts</span>
                  </li>
                ))}
              </ol>
            )}
            <Link className="home-text-link" to="/review">Visit the editor desk <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </section>
        </div>
      </main>

      <footer className="site-frame footer"><span>Commonroom</span><a href="#top">Back to top</a></footer>
    </div>
  )
}

const subjectIcons = new Map<string, typeof BookOpen>([
  ['Web systems', Globe],
  ['Databases', Database],
  ['Distributed systems', Network],
  ['Advanced Microprocessor', Cpu],
])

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
          <p>{lessons[0]?.summary}</p>
        </div>
        <div className="lesson-index-footer">
          <span className="lesson-index-meta"><BookOpen size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /> {lessonCount} {lessonCount === 1 ? 'chapter' : 'chapters'} · {estimatedMinutes} min</span>
          <span className="lesson-index-arrow" aria-hidden="true"><ArrowUpRight size={16} absoluteStrokeWidth /></span>
        </div>
      </Link>
    </li>
  )
}

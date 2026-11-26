import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck, GitPullRequest, MessageSquare, Search } from 'lucide-react'
import { getContributorLeaderboard, getPublishedLessons } from '#/lib/learning.data.functions'
import type { Lesson } from '#/data/lessons'
import { GoogleSignInButton } from '#/components/google-sign-in-button'
import { MobileNav } from '#/components/mobile-nav'

export const Route = createFileRoute('/')({
  loader: async () => {
    const [{ lessons }, leaderboard] = await Promise.all([getPublishedLessons(), getContributorLeaderboard()])
    return { lessons, leaderboard }
  },
  component: Home,
})

function Home() {
  const { lessons, leaderboard } = Route.useLoaderData()
  const [activeSubject, setActiveSubject] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const subjects = [...new Set(lessons.map((lesson) => lesson.subject))].sort()
  const query = search.trim().toLowerCase()
  const visibleLessons = lessons.filter((lesson) =>
    (!activeSubject || lesson.subject === activeSubject) &&
    `${lesson.title} ${lesson.subject} ${lesson.summary}`.toLowerCase().includes(query),
  )

  return (
    <div className="site-frame">
      <header className="topbar" id="top">
        <Link to="/" className="brand" aria-label="Commonroom home">
          <span className="brand-mark"><BookOpenCheck size={18} /></span>
          <span>commonroom</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#library">Library</a>
          <a href="#how-it-works">How it works</a>
          <a href="#contributors">Contributors</a>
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
          <div>
            <p className="home-kicker">The open study commons</p>
            <h1 id="home-title">Study the essentials.<br />Improve the notes.</h1>
            <p className="home-intro">Read short lessons on core university subjects. If an explanation could be clearer, suggest an edit for the next reader.</p>
            <a className="button-primary" href="#library">Browse lessons <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
          <div className="study-map" aria-hidden="true">
            <div className="study-map-track">
              <span><BookOpen size={18} /> Lesson</span>
              <ArrowRight size={16} />
              <span><MessageSquare size={18} /> Feedback</span>
              <ArrowRight size={16} />
              <span><GitPullRequest size={18} /> Revision</span>
            </div>
          </div>
        </section>

        <section id="library" className="home-library" aria-labelledby="library-title">
          <div className="home-library-heading">
            <h2 id="library-title">Lesson library</h2>
            <label className="library-search">
              <Search size={17} aria-hidden="true" />
              <input type="search" aria-label="Search lessons" placeholder="Search lessons" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
          </div>

          <div className="subject-filters" role="group" aria-label="Filter by subject">
            <button type="button" aria-pressed={activeSubject === null} onClick={() => setActiveSubject(null)}>All subjects</button>
            {subjects.map((subject) => (
              <button key={subject} type="button" aria-pressed={activeSubject === subject} onClick={() => setActiveSubject(subject)}>{subject}</button>
            ))}
          </div>
          <p className="sr-only" role="status">{visibleLessons.length} {visibleLessons.length === 1 ? 'lesson' : 'lessons'} found</p>

          <ul className="lesson-index">
            {visibleLessons.map((lesson) => <LessonRow key={lesson.slug} lesson={lesson} />)}
          </ul>
          {visibleLessons.length === 0 && <p className="library-empty">No lessons match. Try another subject or search term.</p>}
        </section>

        <div className="home-community">
          <section id="how-it-works" aria-labelledby="workflow-title">
            <h2 id="workflow-title">How it works</h2>
            <ol className="study-steps">
              <li><strong>Read a lesson</strong><p>Follow the sources and try a quick check.</p></li>
              <li><strong>Share feedback</strong><p>Tell us whether the explanation helped.</p></li>
              <li><strong>Suggest an edit</strong><p>Propose a rewrite, example, or illustration for editors to review.</p></li>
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

      <footer className="footer"><span>Commonroom</span><a href="#top">Back to top</a></footer>
    </div>
  )
}

function LessonRow({ lesson }: { lesson: Lesson }) {
  return (
    <li>
      <Link to="/lessons/$slug" params={{ slug: lesson.slug }} className="lesson-index-link">
        <span className="lesson-index-subject">{lesson.subject}</span>
        <div className="lesson-index-title">
          <h3>{lesson.title}</h3>
          <p>{lesson.summary}</p>
        </div>
        <span className="lesson-index-meta">{lesson.level} · {lesson.readMinutes} min</span>
        <ArrowUpRight size={18} aria-hidden="true" />
      </Link>
    </li>
  )
}

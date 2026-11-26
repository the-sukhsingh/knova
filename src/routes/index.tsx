import { useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  FlaskConical,
  Menu,
  Search,
  Sparkles,
  ThumbsUp,
  UsersRound,
} from 'lucide-react'
import { getContributorLeaderboard, getPublishedLessons } from '#/lib/learning.data.functions'
import type { Lesson } from '#/data/lessons'
import { GoogleSignInButton } from '#/components/google-sign-in-button'

export const Route = createFileRoute('/')({
  loader: async () => {
    const [{ lessons }, leaderboard] = await Promise.all([getPublishedLessons(), getContributorLeaderboard()])
    return { lessons, leaderboard }
  },
  component: Home,
})

function Home() {
  const { lessons, leaderboard } = Route.useLoaderData()
  const [activeSubject, setActiveSubject] = useState('All notes')
  const [search, setSearch] = useState('')
  const subjects = ['All notes', ...Array.from(new Set(lessons.map((lesson) => lesson.subject))).sort()]
  const visibleLessons = useMemo(
    () => lessons.filter((lesson) => {
      const matchesSubject = activeSubject === 'All notes' || lesson.subject === activeSubject
      const query = search.trim().toLowerCase()
      const matchesSearch = !query || `${lesson.title} ${lesson.subject} ${lesson.summary}`.toLowerCase().includes(query)
      return matchesSubject && matchesSearch
    }),
    [activeSubject, search],
  )

  return (
    <main className="site-frame">
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Commonroom home">
          <span className="brand-mark"><BookOpenCheck size={19} strokeWidth={2.4} /></span>
          <span>commonroom<span className="brand-period">.</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="nav-active" href="#library">Library</a>
          <a href="#how-it-works">How it works</a>
          <a href="#contributors">Contributors</a>
          <Link to="/review">Editor desk</Link>
          <Link to="/profile">Profile</Link>
        </nav>
        <div className="top-actions">
          <button className="mobile-menu" aria-label="Open navigation"><Menu size={20} /></button>
          <GoogleSignInButton />
        </div>
      </header>

      <section className="hero-grid" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> THE OPEN STUDY COMMONS <span className="eyebrow-rule" /></div>
          <h1 id="hero-title">Learn it.<br /><em>Make it clearer.</em></h1>
          <p className="hero-lede">Good explanations get better when more people can work on them. Read a lesson, try a tiny check, and help the next person understand it faster.</p>
          <div className="hero-actions">
            <a className="button-primary" href="#library">Explore the library <ArrowRight size={17} /></a>
            <a className="text-link" href="#how-it-works">Our open notebook <ArrowDownRight size={16} /></a>
          </div>
          <div className="reader-proof"><span><strong>A shared notebook</strong> that gets clearer with each thoughtful contribution.</span></div>
        </div>

        <div className="hero-art" aria-label="Illustration of a lesson being revised together">
          <div className="art-label art-label-top">A NOTE IN PROGRESS <span>✳</span></div>
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="lesson-sheet">
            <div className="sheet-head"><span className="sheet-dot" /><span>FIELD NOTE 014</span><span className="sheet-status">REVISED 12×</span></div>
            <div className="sheet-title">Cache invalidation,<br /><i>without the folklore.</i></div>
            <div className="sheet-scribble"><span /><span /><span /></div>
            <div className="sheet-highlight">A cache is a copy<br />with an expiry story.</div>
            <div className="sheet-foot"><span>WEB SYSTEMS / 08 MIN</span><span className="sheet-check"><Check size={13} /></span></div>
          </div>
          <div className="annotation annotation-left"><span className="annotation-line" />Clearer analogy<br /><b>by Mira S.</b></div>
          <div className="annotation annotation-right"><span className="annotation-stamp"><ThumbsUp size={15} /></span><b>94%</b><br />found this useful</div>
          <div className="art-label art-label-bottom">A LITTLE BETTER, TOGETHER <span>↗</span></div>
          <div className="sunburst" aria-hidden="true">✳</div>
        </div>
      </section>

      <section className="experiment-ribbon" aria-label="Current learning experiment">
        <div className="experiment-icon"><FlaskConical size={19} /></div>
        <div className="experiment-copy"><span className="mini-label">ON THE BENCH</span><strong>Which explanation makes caching click?</strong><span>Try the quick check in the cache lesson. Connect Flagsmith to assign and compare lesson variants.</span></div>
        <div className="experiment-status"><span className="pulse-dot" /> EXPERIMENT PREVIEW</div>
        <a href="#library" className="ribbon-link" aria-label="See lessons in the experiment"><ArrowUpRight size={20} /></a>
      </section>

      <section id="library" className="library-section">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-dot" /> THE LIBRARY</div><h2>Core ideas, <em>well tended.</em></h2><p>Start with the thing you’ve been meaning to understand.</p></div>
          <div className="library-count"><span>{String(lessons.length).padStart(2, '0')}</span><span>OPEN<br />NOTES</span></div>
        </div>

        <div className="library-tools">
          <div className="subject-tabs" role="tablist" aria-label="Filter lessons by subject">
            {subjects.map((subject) => <button key={subject} type="button" role="tab" aria-selected={activeSubject === subject} className={activeSubject === subject ? 'subject-tab selected' : 'subject-tab'} onClick={() => setActiveSubject(subject)}>{subject}</button>)}
          </div>
          <label className="search-box"><Search size={17} /><input aria-label="Search lessons" placeholder="Find a note" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label>
        </div>

        <div className="lesson-grid">
          {visibleLessons.map((lesson, index) => <LessonCard key={lesson.slug} lesson={lesson} index={index} />)}
          {visibleLessons.length === 0 && <div className="empty-state"><CircleHelp size={22} /><strong>No notes found</strong><span>Try a different phrase or subject.</span></div>}
        </div>
      </section>

      <section id="how-it-works" className="how-section">
        <div className="how-intro"><div className="eyebrow"><span className="eyebrow-dot" /> A LIVING NOTEBOOK</div><h2>Read.<br /><em>Respond.</em><br />Refine.</h2><p>Every note has a source trail and a revision history. Your voice can make the next draft clearer.</p><a className="text-link" href="#library">See how notes grow <ArrowRight size={15} /></a></div>
        <div className="how-steps">
          <div className="how-step"><span className="step-number">01</span><div><strong>Start with a good question</strong><p>Short lessons point back to the books, articles, and videos they came from.</p></div><BookOpen size={20} /></div>
          <div className="how-step"><span className="step-number">02</span><div><strong>Tell us what clicked</strong><p>Answer a quick check or flag the part that needs a better explanation.</p></div><CircleHelp size={20} /></div>
          <div className="how-step"><span className="step-number">03</span><div><strong>Help shape the next draft</strong><p>Suggest a rewrite, a diagram, or a missing example. Editors review before anything rolls out.</p></div><Sparkles size={20} /></div>
        </div>
      </section>

      <section id="contributors" className="contributors-section">
        <div className="contributors-title"><div className="eyebrow"><span className="eyebrow-dot" /> PEOPLE WHO MAKE IT CLEAR</div><h2>Clarity is a <em>team effort.</em></h2></div>
        <div className="leaderboard-card">
          <div className="leaderboard-head"><div><span className="mini-label">THIS WEEK’S MARGIN NOTES</span><strong>Most helpful hands</strong></div><UsersRound size={19} /></div>
          {leaderboard.length === 0 ? <div className="leaderboard-empty">No points yet this week. Accepted suggestions and thoughtful reviews will show up here.</div> : leaderboard.map((entry, index) => <div className="contributor-row" key={`${entry.rank_position}-${entry.display_name}`}><span className="rank">{String(entry.rank_position).padStart(2, '0')}</span>{entry.avatar_url ? <img className="contributor-avatar" src={entry.avatar_url} alt="" /> : <span className={`contributor-avatar ${['avatar-orange', 'avatar-blue', 'avatar-green'][index % 3]}`}>{entry.display_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>}<span className="contributor-name">{entry.display_name}<small>{entry.accepted_suggestions} accepted suggestions · {entry.reviews_completed} reviews</small></span><span className="contributor-score">+{entry.points} <span>pts</span></span></div>)}
          <Link className="leaderboard-link" to="/review">Visit the editor desk <ArrowRight size={15} /></Link>
        </div>
      </section>

      <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><BookOpenCheck size={17} /></span><span>commonroom<span className="brand-period">.</span></span></Link><span>Made for curious minds, together.</span><a href="#library">Back to the top <ChevronDown size={14} className="up-chevron" /></a></footer>
    </main>
  )
}

function LessonCard({ lesson, index }: { lesson: Lesson; index: number }) {
  return (
    <Link to="/lessons/$slug" params={{ slug: lesson.slug }} className={`lesson-card card-${lesson.accent}`} style={{ animationDelay: `${index * 80}ms` }}>
      <div className="card-topline"><span className="subject-label">{lesson.subject}</span><span className="card-arrow"><ArrowUpRight size={18} /></span></div>
      <div className="card-art" aria-hidden="true"><CardIllustration accent={lesson.accent} /></div>
      <div className="lesson-card-copy"><div className="card-meta"><span>{lesson.level}</span><span className="meta-dot" /><span><Clock3 size={13} /> {lesson.readMinutes} min</span></div><h3>{lesson.title}</h3><p>{lesson.summary}</p><div className="card-foot"><span><ThumbsUp size={14} /> {lesson.helpfulPercent}% found useful</span><span>{lesson.revisionCount} edits <ArrowRight size={13} /></span></div></div>
    </Link>
  )
}

function CardIllustration({ accent }: { accent: (typeof lessons)[number]['accent'] }) {
  if (accent === 'citrus') return <div className="cache-visual"><div className="cache-cloud"><span /><span /><span /></div><div className="cache-arrows"><i /><i /></div><div className="cache-box"><BookOpen size={20} /></div><div className="cache-lines"><i /><i /><i /></div><span className="tiny-spark">✳</span></div>
  if (accent === 'sky') return <div className="index-visual"><div className="index-pages"><i /><i /><i /><i /></div><div className="index-book"><span /><span /><span /></div><div className="index-ribbon">A—Z</div><span className="tiny-spark">✳</span></div>
  return <div className="network-visual"><div className="network-lines"><i /><i /><i /></div><span className="network-node node-a">A</span><span className="network-node node-b">B</span><span className="network-node node-c">C</span><span className="network-node node-d">D</span><span className="tiny-spark">✳</span></div>
}

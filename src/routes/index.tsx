import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, Plus, Search, X } from 'lucide-react'
import { getContributorLeaderboard, getPublishedLessons } from '#/lib/learning.data.functions'
import type { Lesson } from '#/data/lessons'
import { DEFAULT_ROLLOUT_POLICY } from '#/lib/content-rollout'
import { SiteFooter, SiteHeader } from '#/components/site-header'
import { validateLibrarySearch, type LibrarySearch } from '#/lib/library-search'
import { readReadingHistory, READING_HISTORY_KEY, COMPLETED_CHAPTERS_KEY } from '../lib/reading-history'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/')({
  validateSearch: validateLibrarySearch,
  loader: async () => {
    const [{ lessons }, leaderboard] = await Promise.all([getPublishedLessons(), getContributorLeaderboard()])
    return { lessons, leaderboard }
  },
  head: () => ({ meta: [{ title: 'Knova — course notes that readers make clearer' }] }),
  component: Home,
})

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-')

// One entrance on first paint, nothing on later interactions.
const rise = 'animate-in fade-in-0 slide-in-from-bottom-1.5 fill-mode-both duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'

const wrap = 'mx-auto w-full max-w-[68rem] px-5 sm:px-8'

const descriptions: Record<string, string> = {
  'Advanced Microprocessor': '8085 and 8086 architecture, timing diagrams, interrupts, and the support chips around them.',
  'Web systems': 'How browsers, servers and caches cooperate to get a page onto your screen.',
  Databases: 'Storage, indexes and queries, and the trade-offs behind each design.',
  'Distributed systems': 'Replicas, consistency and coordination when one machine isn’t enough.',
}

function Home() {
  const { lessons, leaderboard } = Route.useLoaderData()
  const librarySearch = Route.useSearch()
  const navigate = Route.useNavigate()
  const searchInput = useRef<HTMLInputElement>(null)
  const { subject: activeSubject, q: search = '' } = librarySearch

  function updateLibrarySearch(next: LibrarySearch) {
    void navigate({ search: next, replace: true, resetScroll: false, hash: true, hashScrollIntoView: false })
  }

  const subjects = useMemo(() => [...new Set(lessons.map((lesson) => lesson.subject))].sort(), [lessons])
  const query = search.trim().toLowerCase()
  const visibleLessons = lessons.filter(
    (lesson) =>
      (!activeSubject || lesson.subject === activeSubject) &&
      `${lesson.title} ${lesson.subject} ${lesson.summary}`.toLowerCase().includes(query),
  )
  const visibleSubjects = [...new Set(visibleLessons.map((lesson) => lesson.subject))]
  const helpfulShare = Math.round(DEFAULT_ROLLOUT_POLICY.minimumHelpful * 100)

  return (
    <div id="top" className="min-h-dvh bg-canvas text-zinc-900 antialiased selection:bg-zinc-900/10">
      <SiteHeader active="library" librarySearch={librarySearch} />

      <main>
        {/* Hero */}
        <section aria-labelledby="home-title" className={cn(wrap, 'pb-20 pt-20 sm:pt-28')}>
          <h1
            id="home-title"
            className={cn('max-w-[15ch] text-balance font-serif text-[3rem] font-normal leading-[0.98] tracking-[-0.02em] sm:text-[4.75rem]', rise)}
          >
            Course notes that get <em className="italic text-moss">clearer</em> every time someone reads them.
          </h1>
          <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,34rem)_1fr] md:items-end">
            <p className={cn('text-pretty text-[1.0625rem] leading-[1.65] text-zinc-600', rise, 'delay-100')}>
              Knova is a free library of university course chapters. When a sentence doesn’t land, any reader can rewrite it. The rewrite goes to a few
              readers first, and it only replaces the original once they say it reads better.
            </p>
            <div className={cn('flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end', rise, 'delay-150')}>
              <a
                href="#library"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-zinc-900 pl-5 pr-4 text-[0.9375rem] font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.97]"
              >
                Start reading <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </a>
              <a href="#how-it-works" className="text-[0.9375rem] text-zinc-600 underline decoration-zinc-300 underline-offset-[6px] transition-colors hover:text-zinc-900 hover:decoration-zinc-900">
                How edits work
              </a>
            </div>
          </div>
          <p className={cn('mt-12 text-[0.8125rem] text-zinc-500', rise, 'delay-200')}>
            <span className="tabular-nums">{subjects.length}</span> {subjects.length === 1 ? 'subject' : 'subjects'} ·{' '}
            <span className="tabular-nums">{lessons.length}</span> chapters · no account needed to read
          </p>
        </section>

        {/* The product, shown rather than described */}
        <section aria-label="An edit in progress" className={cn(wrap, 'pb-24')}>
          <EditSpecimen />
        </section>

        <ContinueReading lessons={lessons} />

        {/* Library */}
        <section id="library" aria-labelledby="library-title" tabIndex={-1} className="scroll-mt-16 border-t border-zinc-200 outline-none">
          <div className={cn(wrap, 'py-20')}>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="library-title" className="font-serif text-[2.5rem] font-normal leading-none tracking-[-0.015em]">The library</h2>
                <p className="mt-3 text-[0.875rem] text-zinc-500" role="status">
                  <span className="tabular-nums">{visibleLessons.length}</span> {visibleLessons.length === 1 ? 'chapter' : 'chapters'}
                  {query ? ` matching “${search.trim()}”` : ` across ${visibleSubjects.length} ${visibleSubjects.length === 1 ? 'subject' : 'subjects'}`}
                </p>
              </div>
              <label className="relative flex w-full items-center border-b border-zinc-300 transition-colors focus-within:border-zinc-900 sm:w-72">
                <Search size={15} strokeWidth={1.75} className="pointer-events-none absolute left-0 text-zinc-400" aria-hidden="true" />
                <input
                  ref={searchInput}
                  type="search"
                  aria-label="Search chapters"
                  placeholder="Search chapters"
                  value={search}
                  onChange={(event) => updateLibrarySearch({ ...librarySearch, q: event.target.value || undefined })}
                  className="h-10 w-full bg-transparent pl-6 text-base text-zinc-900 outline-none placeholder:text-zinc-400 sm:text-[0.9375rem]"
                />
              </label>
            </div>

            {subjects.length > 1 && (
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[0.875rem]" role="group" aria-label="Filter by subject">
                <SubjectTab active={!activeSubject} onClick={() => updateLibrarySearch({ ...librarySearch, subject: undefined })}>All</SubjectTab>
                {subjects.map((subject) => (
                  <SubjectTab key={subject} active={activeSubject === subject} onClick={() => updateLibrarySearch({ ...librarySearch, subject })}>
                    {subject}
                  </SubjectTab>
                ))}
              </div>
            )}

            {visibleSubjects.length > 0 ? (
              <ul className="mt-10 border-t border-zinc-200">
                {visibleSubjects.map((subject) => {
                  const all = lessons.filter((lesson) => lesson.subject === subject)
                  const matches = visibleLessons.filter((lesson) => lesson.subject === subject)
                  return <SubjectRow key={subject} subject={subject} lessons={all} matches={query ? matches : []} />
                })}
              </ul>
            ) : (
              <div className="mt-10 border-t border-zinc-200 pt-10">
                <p className="text-[0.9375rem] text-zinc-600">Nothing matches that search.</p>
                <button
                  type="button"
                  onClick={() => {
                    updateLibrarySearch({ subject: undefined, q: undefined })
                    searchInput.current?.focus()
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 text-[0.875rem] text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900"
                >
                  <X size={14} strokeWidth={1.75} aria-hidden="true" /> Clear search
                </button>
              </div>
            )}
          </div>
        </section>

        {/* How edits work */}
        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50">
          <div className={cn(wrap, 'py-20')}>
            <h2 id="how-title" className="max-w-[20ch] text-balance font-serif text-[2.5rem] font-normal leading-[1.05] tracking-[-0.015em]">
              How a better sentence reaches every reader.
            </h2>
            <ol className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              <Step n="01" title="Read">Every chapter lists the textbook pages and papers it draws from, so you can check the source.</Step>
              <Step n="02" title="Rewrite">Pick a paragraph that confused you and write it the way you wish it had been explained.</Step>
              <Step n="03" title="Trial">A small share of signed-in readers sees your version and answers one question: was it clearer?</Step>
              <Step n="04" title="Roll out">
                After {DEFAULT_ROLLOUT_POLICY.minimumVotes} votes, if {helpfulShare}% say yes it replaces the original for everyone. If not, it’s paused.
              </Step>
            </ol>
          </div>
        </section>

        {leaderboard.length > 0 && (
          <section aria-labelledby="readers-title" className="border-t border-zinc-200">
            <div className={cn(wrap, 'grid gap-10 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]')}>
              <div>
                <h2 id="readers-title" className="font-serif text-[2rem] font-normal leading-[1.1] tracking-[-0.01em]">This week’s editors</h2>
                <p className="mt-3 max-w-[36ch] text-[0.875rem] leading-[1.6] text-zinc-500">Readers whose rewrites were accepted or who reviewed someone else’s.</p>
              </div>
              <ol className="border-t border-zinc-200">
                {leaderboard.map((entry) => (
                  <li key={`${entry.rank_position}-${entry.display_name}`} className="flex items-baseline gap-4 border-b border-zinc-200 py-3.5 text-[0.9375rem]">
                    <span className="w-6 shrink-0 text-[0.8125rem] tabular-nums text-zinc-400">{entry.rank_position}</span>
                    <span className="min-w-0 flex-1 truncate text-zinc-900">{entry.display_name}</span>
                    <span className="hidden text-[0.8125rem] text-zinc-500 sm:inline">
                      <span className="tabular-nums">{entry.accepted_suggestions}</span> accepted · <span className="tabular-nums">{entry.reviews_completed}</span> reviewed
                    </span>
                    <span className="w-16 text-right text-[0.8125rem] tabular-nums text-zinc-600">{entry.points} pts</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* Questions */}
        <section id="questions" aria-labelledby="questions-title" className="scroll-mt-16 border-t border-zinc-200">
          <div className={cn(wrap, 'grid gap-10 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]')}>
            <h2 id="questions-title" className="font-serif text-[2rem] font-normal leading-[1.1] tracking-[-0.01em]">Questions</h2>
            <div className="border-t border-zinc-200">
              <Question q="Is Knova free?">Yes. Reading needs no account. You only sign in to rewrite a paragraph or vote on someone else’s.</Question>
              <Question q="What happens to the original text?">
                It stays. During a trial most readers still see the original, and anyone shown the rewrite can switch back to it with one click.
              </Question>
              <Question q="Who decides whether an edit is kept?">
                Readers, by voting. Editors can also pause or reject any change at any point, including after it has rolled out.
              </Question>
              <Question q="Why do I need to sign in to vote?">So each reader counts once, and nobody can vote on their own rewrite.</Question>
              <Question q="Which subjects are covered?">{subjects.length ? `${subjects.join(', ')}. More are being written.` : 'The first subjects are being written now.'}</Question>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

/** A real paragraph mid-edit: the one thing a visitor should remember. */
function EditSpecimen() {
  return (
    <figure className={cn('relative', rise, 'delay-300')}>
      <div className="rounded-[1.75rem] bg-paper p-2 shadow-[0_0_0_1px_rgb(32_40_32/0.07),0_1px_2px_rgb(32_40_32/0.04),0_30px_60px_-30px_rgb(32_40_32/0.25)]">
        <div className="rounded-[1.25rem] border border-zinc-200/80 bg-paper px-6 py-7 sm:px-10 sm:py-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[0.75rem] text-zinc-500">
            <span>Advanced Microprocessor · Chapter 1</span>
            <span className="tabular-nums">6 min read</span>
          </div>
          <p className="mt-5 font-serif text-[1.75rem] leading-[1.15] tracking-[-0.01em] text-zinc-900 sm:text-[2rem]">8085 architecture and registers</p>
          <p className="mt-6 max-w-[62ch] text-[1.0625rem] leading-[1.8] text-zinc-700">
            The Intel 8085 is an 8-bit microprocessor{' '}
            <del className="rounded-[4px] bg-rose-100/70 px-0.5 text-zinc-500 decoration-rose-400/70">fabricated using high-density N-channel silicon-gate MOS technology</del>{' '}
            <ins className="rounded-[4px] bg-emerald-100/80 px-0.5 text-zinc-900 no-underline">built on NMOS, the dense and fast transistor process of the late 1970s</ins>. It runs from a single
            +5&nbsp;V supply, where the 8080 before it needed three.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-zinc-200/80 pt-5 text-[0.8125rem] text-zinc-500">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-sky-500" aria-hidden="true" />
              Rewrite in trial with 10% of readers
            </span>
            <span className="flex items-center gap-3">
              <span className="tabular-nums text-zinc-900">34 of 38</span> said it’s clearer
              <span className="h-1 w-24 overflow-hidden rounded-full bg-zinc-100" aria-hidden="true">
                <span className="block h-full w-[89%] rounded-full bg-moss" />
              </span>
            </span>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-[0.8125rem] text-zinc-500">An example rewrite. Struck text is the original; highlighted text is a reader’s suggestion.</figcaption>
    </figure>
  )
}

function SubjectTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'border-b pb-1 transition-colors duration-150',
        active ? 'border-zinc-900 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-900',
      )}
    >
      {children}
    </button>
  )
}

function SubjectRow({ subject, lessons, matches }: { subject: string; lessons: Lesson[]; matches: Lesson[] }) {
  const minutes = lessons.reduce((total, lesson) => total + lesson.readMinutes, 0)
  return (
    <li className="border-b border-zinc-200">
      <Link to="/lessons/$slug" params={{ slug: slugify(subject) }} className="group grid gap-x-10 gap-y-2 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] md:items-baseline">
        <h3 className="font-serif text-[1.75rem] font-normal leading-[1.1] tracking-[-0.01em] text-zinc-900">{subject}</h3>
        <p className="max-w-[52ch] text-pretty text-[0.9375rem] leading-[1.6] text-zinc-600">
          {descriptions[subject] ?? `The core ideas of ${subject.toLowerCase()}, with sources and worked examples.`}
        </p>
        <span className="inline-flex items-center gap-3 text-[0.8125rem] text-zinc-500">
          <span>
            <span className="tabular-nums">{lessons.length}</span> chapters · <span className="tabular-nums">{minutes}</span> min
          </span>
          <ArrowUpRight size={16} strokeWidth={1.5} className="text-zinc-400 transition-[color,transform] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-900" aria-hidden="true" />
        </span>
      </Link>
      {matches.length > 0 && (
        <div className="-mt-4 grid gap-x-10 pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]"><span aria-hidden="true" className="hidden md:block" /><ul>
          {matches.slice(0, 6).map((lesson) => (
            <li key={lesson.slug}>
              <Link to="/lessons/$slug" params={{ slug: lesson.slug }} className="flex items-baseline justify-between gap-4 py-1.5 text-[0.9375rem] text-zinc-700 transition-colors hover:text-zinc-900">
                <span className="truncate underline decoration-zinc-300 underline-offset-4">{lesson.title}</span>
                <span className="shrink-0 text-[0.8125rem] tabular-nums text-zinc-400">{lesson.readMinutes} min</span>
              </Link>
            </li>
          ))}
        </ul></div>
      )}
    </li>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <li className="border-t border-zinc-300 pt-5">
      <span className="font-serif text-[1.25rem] tabular-nums text-zinc-400">{n}</span>
      <h3 className="mt-6 text-[1rem] font-medium text-zinc-900">{title}</h3>
      <p className="mt-2 text-pretty text-[0.9375rem] leading-[1.6] text-zinc-600">{children}</p>
    </li>
  )
}

function Question({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group border-b border-zinc-200">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1rem] text-zinc-900 [&::-webkit-details-marker]:hidden">
        {q}
        <Plus size={16} strokeWidth={1.5} className="shrink-0 text-zinc-400 transition-transform duration-200 ease-out group-open:rotate-45" aria-hidden="true" />
      </summary>
      <p className="max-w-[60ch] pb-6 text-pretty text-[0.9375rem] leading-[1.65] text-zinc-600">{children}</p>
    </details>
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
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  const lesson = saved && lessons.find((item) => item.slug === saved.history.slug)
  if (!saved || !lesson) return null
  const ids = [...new Set(saved.history.courseIds)]
  const complete = ids.filter((id) => saved.completedIds.includes(id)).length
  const read = saved.completedIds.includes(saved.history.chapterId)
  return (
    <section aria-labelledby="resume-title" className="border-t border-zinc-200">
      <div className={cn(wrap, 'flex flex-wrap items-center gap-x-8 gap-y-3 py-6')}>
        <p id="resume-title" className="text-[0.8125rem] text-zinc-500">{read ? 'Last read' : 'Pick up where you left off'}</p>
        <Link to="/lessons/$slug" params={{ slug: lesson.slug }} className="group inline-flex min-w-0 items-center gap-2 text-[0.9375rem] text-zinc-900">
          <span className="truncate underline decoration-zinc-300 underline-offset-4 group-hover:decoration-zinc-900">{lesson.title}</span>
          <ArrowRight size={14} strokeWidth={1.75} className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
        <span className="text-[0.8125rem] text-zinc-500">
          <span className="tabular-nums">{complete}</span> of <span className="tabular-nums">{ids.length}</span> chapters read in {lesson.subject}
        </span>
        <button
          type="button"
          className="ml-auto text-[0.8125rem] text-zinc-500 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900"
          onClick={() => {
            try {
              localStorage.removeItem(READING_HISTORY_KEY)
            } catch {}
            setSaved(null)
          }}
        >
          Dismiss
        </button>
      </div>
    </section>
  )
}

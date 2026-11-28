import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, BookOpen, Cpu, Database, GitPullRequest, Globe, MessageSquare, Network, Search, X } from 'lucide-react'
import { getContributorLeaderboard, getPublishedLessons } from '#/lib/learning.data.functions'
import type { Lesson } from '#/data/lessons'
import { SiteFooter, SiteHeader } from '#/components/site-header'
import { validateLibrarySearch, type LibrarySearch } from '#/lib/library-search'
import { readReadingHistory, READING_HISTORY_KEY, COMPLETED_CHAPTERS_KEY } from '../lib/reading-history'
import { cn } from '#/lib/utils'
import { buttonClass, inputClass, interactiveSurfaceClass, largeButton, surfaceClass } from '#/components/ui/tokens'

export const Route = createFileRoute('/')({
  validateSearch: validateLibrarySearch,
  loader: async () => {
    const [{ lessons }, leaderboard] = await Promise.all([getPublishedLessons(), getContributorLeaderboard()])
    return { lessons, leaderboard }
  },
  component: Home,
})

const subjectSlug = (subject: string) => subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')

// One-time entrance on first paint only; never on later interactions.
const enter = 'animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-both duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:animate-none'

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
    <div id="top" className="min-h-dvh bg-white text-zinc-900 antialiased">
      <SiteHeader active="library" librarySearch={librarySearch} />

      <main>
        {/* Hero */}
        <section aria-labelledby="home-title" className="relative overflow-hidden border-b border-zinc-200/70">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_28rem_at_15%_-10%,rgb(244_244_245),transparent_70%)]" />
          <div className="relative mx-auto grid max-w-[72rem] items-center gap-12 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
            <div className="min-w-0">
              <p className={cn('inline-flex h-7 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 text-[0.75rem] font-medium text-zinc-600 shadow-[0_1px_2px_rgb(0_0_0/0.04)]', enter)}>
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Open study commons
              </p>
              <h1 id="home-title" className={cn('mt-6 text-balance text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[3.5rem]', enter, 'delay-75')}>
                A clearer way to <span className="text-zinc-400">understand.</span>
              </h1>
              <p className={cn('mt-5 max-w-[46ch] text-pretty text-[1.0625rem] leading-[1.6] text-zinc-500', enter, 'delay-150')}>
                Explore your subject one chapter at a time. Learn from sourced explanations and help make them clearer for the next student.
              </p>
              <div className={cn('mt-8 flex flex-wrap items-center gap-2', enter, 'delay-200')}>
                <a className={cn(buttonClass.primary, largeButton)} href="#library">
                  Find your subject <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </a>
                <a className={cn(buttonClass.ghost, largeButton)} href="#how-it-works">How it works</a>
              </div>
              <p className={cn('mt-5 text-[0.8125rem] text-zinc-400', enter, 'delay-200')}>Read without an account. Sign in when you want to contribute.</p>
            </div>

            {subjects.length > 0 && (
              <aside aria-label="Available subjects" className={cn(surfaceClass, 'rounded-3xl p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_4px_rgb(0_0_0/0.03),0_24px_48px_-24px_rgb(0_0_0/0.18)]', enter, 'delay-150')}>
                <div className="flex items-center justify-between px-3 pb-2 pt-2.5">
                  <span className="text-[0.75rem] font-medium text-zinc-500">On the bookshelf</span>
                  <span className="text-[0.75rem] tabular-nums text-zinc-400">{subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}</span>
                </div>
                <ul className="space-y-0.5">
                  {subjects.slice(0, 4).map((subject) => {
                    const count = lessons.filter((lesson) => lesson.subject === subject).length
                    const SubjectIcon = subjectIcons.get(subject) ?? BookOpen
                    return (
                      <li key={subject}>
                        <Link
                          to="/lessons/$slug"
                          params={{ slug: subjectSlug(subject) }}
                          className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150 hover:bg-zinc-50"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600" aria-hidden="true">
                            <SubjectIcon size={16} strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[0.875rem] font-medium text-zinc-900">{subject}</span>
                            <span className="block text-[0.75rem] tabular-nums text-zinc-500">{count} {count === 1 ? 'chapter' : 'chapters'}</span>
                          </span>
                          <ArrowUpRight size={15} strokeWidth={1.75} className="text-zinc-300 transition-[color,transform] duration-150 ease-out group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-zinc-900" aria-hidden="true" />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
                <a href="#library" className="mt-1 flex h-10 items-center justify-between rounded-2xl px-3 text-[0.8125rem] text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900">
                  View the library <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </a>
              </aside>
            )}
          </div>
        </section>

        <ContinueReading lessons={lessons} />

        {/* Library */}
        <section id="library" aria-labelledby="library-title" tabIndex={-1} className="mx-auto max-w-[72rem] scroll-mt-20 px-5 py-16 outline-none sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 id="library-title" className="text-balance text-[1.5rem] font-semibold leading-[1.2] tracking-[-0.015em]">What are you studying?</h2>
              <p className="text-[0.875rem] text-zinc-500" role="status">
                <span className="tabular-nums">{visibleSubjects.length}</span> {visibleSubjects.length === 1 ? 'subject' : 'subjects'},{' '}
                <span className="tabular-nums">{visibleLessons.length}</span> {visibleLessons.length === 1 ? 'chapter' : 'chapters'}
                {query ? ' matching your search' : ' to explore'}
              </p>
            </div>
            <label className="relative flex w-full items-center sm:w-72">
              <Search size={15} strokeWidth={1.75} className="pointer-events-none absolute left-3.5 text-zinc-400" aria-hidden="true" />
              <input
                ref={searchInput}
                type="search"
                aria-label="Search subjects and chapters"
                placeholder="Search subjects or chapters"
                value={search}
                onChange={(event) => updateLibrarySearch({ ...librarySearch, q: event.target.value || undefined })}
                className={cn(inputClass, 'h-10 w-full pl-10 sm:text-[0.875rem]')}
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-1.5" role="group" aria-label="Filter by subject">
            <FilterChip active={activeSubject === undefined} onClick={() => updateLibrarySearch({ ...librarySearch, subject: undefined })}>All subjects</FilterChip>
            {subjects.map((subject) => (
              <FilterChip key={subject} active={activeSubject === subject} onClick={() => updateLibrarySearch({ ...librarySearch, subject })}>{subject}</FilterChip>
            ))}
          </div>

          {visibleSubjects.length > 0 && (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleSubjects.map((subject) => (
                <SubjectCard key={subject} subject={subject} lessons={lessons.filter((lesson) => lesson.subject === subject)} />
              ))}
            </ul>
          )}
          {visibleLessons.length === 0 && (
            <div className="mt-6 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-zinc-200 px-6 py-12 text-center">
              <p className="text-[0.875rem] text-zinc-600">No subjects or chapters match your search.</p>
              <button
                type="button"
                className={buttonClass.secondary}
                onClick={() => {
                  updateLibrarySearch({ subject: undefined, q: undefined })
                  searchInput.current?.focus()
                }}
              >
                <X size={14} strokeWidth={1.75} aria-hidden="true" /> Clear filters
              </button>
            </div>
          )}
        </section>

        {/* How it works + contributors */}
        <div className="border-t border-zinc-200/70">
          <div className="mx-auto grid max-w-[72rem] gap-14 px-5 py-16 sm:px-8 md:grid-cols-2 md:gap-16">
            <OpenSection id="how-it-works" title="How it works" description="Every explanation gets better with each reader.">
              <ol>
                <Step icon={<BookOpen size={15} strokeWidth={1.75} />} title="Read a lesson" body="Follow the sources and try a quick check." />
                <Step icon={<MessageSquare size={15} strokeWidth={1.75} />} title="Share feedback" body="Tell us whether the explanation helped." />
                <Step icon={<GitPullRequest size={15} strokeWidth={1.75} />} title="Suggest an edit" body="Propose a rewrite, example or illustration for editors to review." />
              </ol>
            </OpenSection>

            <OpenSection id="contributors" title="This week’s contributors" description="Points come from accepted suggestions and completed reviews.">
              {leaderboard.length === 0 ? (
                <p className="text-[0.875rem] leading-[1.6] text-zinc-500">Accepted suggestions and completed reviews will show up here.</p>
              ) : (
                <ol>
                  {leaderboard.map((entry) => (
                    <li key={`${entry.rank_position}-${entry.display_name}`} className="flex items-center gap-3 border-t border-zinc-100 py-3 first:border-t-0 first:pt-0">
                      <span className="w-6 text-[0.75rem] tabular-nums text-zinc-400">{entry.rank_position}</span>
                      {entry.avatar_url ? (
                        <img className="size-8 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10" src={entry.avatar_url} alt="" />
                      ) : (
                        <span className="flex size-8 items-center justify-center rounded-full bg-zinc-100 text-[0.75rem] font-semibold uppercase text-zinc-600" aria-hidden="true">{entry.display_name.slice(0, 1)}</span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.875rem] font-medium text-zinc-900">{entry.display_name}</span>
                        <span className="block text-[0.75rem] text-zinc-500">
                          <span className="tabular-nums">{entry.accepted_suggestions}</span> accepted · <span className="tabular-nums">{entry.reviews_completed}</span> reviewed
                        </span>
                      </span>
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[0.75rem] font-medium tabular-nums text-zinc-700">{entry.points} pts</span>
                    </li>
                  ))}
                </ol>
              )}
              <Link className={cn(buttonClass.secondary, 'mt-6')} to="/review">
                Visit the editor desk <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </OpenSection>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

function OpenSection({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 space-y-6">
      <div className="space-y-1.5">
        <h2 id={`${id}-title`} className="text-balance text-[1.25rem] font-semibold leading-[1.25] tracking-[-0.01em]">{title}</h2>
        <p className="max-w-[48ch] text-pretty text-[0.875rem] leading-[1.6] text-zinc-500">{description}</p>
      </div>
      {children}
    </section>
  )
}

function Step({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <li className="flex gap-3.5 border-t border-zinc-100 py-4 first:border-t-0 first:pt-0">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-600" aria-hidden="true">{icon}</span>
      <div className="space-y-0.5 pt-0.5">
        <p className="text-[0.875rem] font-medium text-zinc-900">{title}</p>
        <p className="text-pretty text-[0.875rem] leading-[1.55] text-zinc-500">{body}</p>
      </div>
    </li>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center rounded-full px-3.5 text-[0.8125rem] transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97]',
        active
          ? 'bg-zinc-900 font-medium text-white shadow-[0_1px_2px_rgb(0_0_0/0.12)]'
          : 'bg-white text-zinc-600 shadow-[0_0_0_1px_rgb(0_0_0/0.08)] hover:bg-zinc-50 hover:text-zinc-900',
      )}
    >
      {children}
    </button>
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
  const percent = ids.length ? Math.round((complete / ids.length) * 100) : 0
  return (
    <section aria-labelledby="resume-title" className="mx-auto max-w-[72rem] px-5 pt-10 sm:px-8">
      <div className={cn(surfaceClass, 'flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl p-5 sm:p-6')}>
        <div className="min-w-0 flex-1 space-y-1">
          <p id="resume-title" className="text-[0.75rem] font-medium text-zinc-500">{read ? 'Your last chapter' : 'Continue reading'}</p>
          <Link to="/lessons/$slug" params={{ slug: lesson.slug }} className="block truncate text-[1rem] font-semibold text-zinc-900 hover:underline hover:decoration-zinc-300 hover:underline-offset-4">
            {lesson.title}
          </Link>
          <p className="text-[0.8125rem] text-zinc-500">{lesson.subject} · <span className="tabular-nums">{lesson.readMinutes}</span> min read</p>
        </div>
        <div className="w-full space-y-1.5 sm:w-56">
          <div className="flex justify-between text-[0.75rem] text-zinc-500">
            <span><span className="tabular-nums">{complete}</span> of <span className="tabular-nums">{ids.length}</span> chapters read</span>
            <span className="tabular-nums">{percent}%</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={complete} aria-valuemin={0} aria-valuemax={ids.length || 1} aria-label={`Reading progress in ${lesson.subject}`}>
            <div className="h-full rounded-full bg-zinc-900" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-[0.6875rem] text-zinc-400">Saved on this device</p>
        </div>
        <div className="flex items-center gap-1">
          <Link className={buttonClass.primary} to="/lessons/$slug" params={{ slug: lesson.slug }}>
            {read ? 'Review chapter' : 'Continue'} <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className={buttonClass.icon}
            aria-label="Dismiss reading history"
            title="Dismiss"
            onClick={() => { try { localStorage.removeItem(READING_HISTORY_KEY) } catch {} setSaved(null) }}
          >
            <X size={15} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </section>
  )
}

const subjectIcons = new Map<string, typeof BookOpen>([
  ['Web systems', Globe],
  ['Databases', Database],
  ['Distributed systems', Network],
  ['Advanced Microprocessor', Cpu],
])

const subjectDescriptions: Record<string, string> = {
  'Advanced Microprocessor': 'From processor architecture and assembly to memory, interrupts and peripheral interfaces.',
  'Web systems': 'Understand how browsers, servers and caches work together to deliver the web.',
  Databases: 'Explore how data is stored, indexed and retrieved, and the trade-offs behind each choice.',
  'Distributed systems': 'Make sense of replicas, consistency and coordination across machines.',
}

function SubjectCard({ subject, lessons }: { subject: string; lessons: Lesson[] }) {
  const SubjectIcon = subjectIcons.get(subject) ?? BookOpen
  const lessonCount = lessons.length
  const estimatedMinutes = lessons.reduce((total, lesson) => total + lesson.readMinutes, 0)
  return (
    <li>
      <Link to="/lessons/$slug" params={{ slug: subjectSlug(subject) }} className={cn(interactiveSurfaceClass, 'group flex h-full flex-col gap-4 p-5')}>
        <span className="flex size-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600" aria-hidden="true">
          <SubjectIcon size={16} strokeWidth={1.75} />
        </span>
        <div className="space-y-1.5">
          <h3 className="text-balance text-[1rem] font-semibold leading-[1.3] tracking-[-0.005em] text-zinc-900">{subject}</h3>
          <p className="line-clamp-3 text-pretty text-[0.875rem] leading-[1.55] text-zinc-500">
            {subjectDescriptions[subject] ?? `Explore the core ideas in ${subject.toLowerCase()}, with sources and examples along the way.`}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3.5">
          <span className="text-[0.8125rem] text-zinc-500">
            <span className="tabular-nums">{lessonCount}</span> {lessonCount === 1 ? 'chapter' : 'chapters'} · <span className="tabular-nums">{estimatedMinutes}</span> min
          </span>
          <span className="flex size-7 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 transition-[background-color,color] duration-150 group-hover:bg-zinc-900 group-hover:text-white" aria-hidden="true">
            <ArrowUpRight size={14} strokeWidth={1.75} />
          </span>
        </div>
      </Link>
    </li>
  )
}

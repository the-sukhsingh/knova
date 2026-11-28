import { Link } from '@tanstack/react-router'
import { mockSubjects, getSubjectBySlug } from './data/mock'
import { chapterNumber } from './components/navigation/sidebar'
import { IconArrowRight, IconClock } from './components/ui/icons'
import { useProgress } from './lib/progress'
import { cn } from './lib/utils'
import { MicroprocessorHeroPlate } from './components/interactive/microprocessor/microprocessor-hero-plate'

const readingMinutes = (value: string) => Number.parseInt(value, 10) || 0

export function SubjectOverviewPage({ subjectSlug }: { subjectSlug: string }) {
  const { isChapterCompleted } = useProgress()
  const subject = getSubjectBySlug(subjectSlug) ?? mockSubjects[0]!
  const chapters = subject.sections.flatMap((section) => section.chapters.map((chapter) => ({ section, chapter })))
  const completed = chapters.filter(({ chapter }) => isChapterCompleted(chapter.id)).length
  const next = chapters.find(({ chapter }) => !isChapterCompleted(chapter.id))
  const first = chapters[0]
  const action = next ?? first
  const isMicroprocessor = subject.id === 'advanced-microprocessor'

  const percent = chapters.length ? Math.round((completed / chapters.length) * 100) : 0

  return (
    <div className="ws-frame ws-overview space-y-12">
      <header className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="min-w-0 space-y-4">
          <p className="inline-flex h-7 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 text-[0.75rem] font-medium text-zinc-600 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            <span className="tabular-nums">{subject.sections.length}</span> topics
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">·</span>
            <span className="tabular-nums">{chapters.length}</span> chapters
          </p>
          <h1 className="text-balance text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em] text-zinc-900 dark:text-zinc-50 sm:text-[2.5rem]">{subject.title}</h1>
          <p className="max-w-[58ch] text-pretty text-[1rem] leading-[1.6] text-zinc-500 dark:text-zinc-400">{subject.description}</p>
        </div>
        {isMicroprocessor ? (
          <div className="overflow-hidden rounded-3xl bg-zinc-950 p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_24px_48px_-24px_rgb(0_0_0/0.35)]">
            <MicroprocessorHeroPlate />
          </div>
        ) : (
          <div className="ws-course-plate rounded-3xl" aria-hidden="true">
            <span className="ws-plate-axis ws-plate-axis-y">{subject.shortTitle}</span>
            <span className="ws-plate-axis ws-plate-axis-x">Course</span>
            <i className="ws-plate-fit" />
            <i className="ws-plate-point" style={{ left: '20%', bottom: '28%' }} />
            <i className="ws-plate-point" style={{ left: '38%', bottom: '49%' }} />
            <i className="ws-plate-point" style={{ left: '55%', bottom: '47%' }} />
            <i className="ws-plate-point" style={{ left: '76%', bottom: '73%' }} />
            <span className="ws-plate-caption">Learn by building</span>
          </div>
        )}
      </header>

      <section aria-label="Course progress" className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl border border-transparent bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)] sm:p-6">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[0.9375rem] font-semibold text-zinc-900 dark:text-zinc-100">
              <span className="tabular-nums">{completed}</span> of <span className="tabular-nums">{chapters.length}</span> chapters complete
            </p>
            <span className="text-[0.8125rem] tabular-nums text-zinc-500">{percent}%</span>
          </div>
          {chapters.length > 0 && (
            <div className="h-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" role="progressbar" aria-label="Chapters completed" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={chapters.length}>
              <div className="h-full rounded-full bg-zinc-900 transition-[width] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-zinc-100" style={{ width: `${percent}%` }} />
            </div>
          )}
        </div>
        {action && (
          <Link
            className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-full bg-zinc-900 pl-4 pr-3.5 text-[0.8125rem] font-medium text-white shadow-[0_1px_2px_rgb(0_0_0/0.12),inset_0_1px_0_rgb(255_255_255/0.08)] transition-[background-color,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.97] dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            to="/lessons/$slug"
            params={{ slug: action.chapter.slug }}
          >
            <span className="truncate">{next ? (completed ? 'Continue' : 'Start') : 'Review'}: {action.chapter.title}</span>
            <IconArrowRight size={14} />
          </Link>
        )}
      </section>

      {subject.sections.length > 0 && (
        <nav aria-labelledby="course-map-title" className="space-y-4">
          <h2 id="course-map-title" className="text-[1rem] font-semibold text-zinc-900 dark:text-zinc-100">Course map</h2>
          <ol className="grid gap-3 sm:grid-cols-2">
            {subject.sections.map((section) => (
              <li key={section.id}>
                <Link
                  to="/lessons/$slug"
                  params={{ slug: subject.slug }}
                  hash={section.id}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-transparent bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow,transform] duration-200 ease-out hover:shadow-[0_0_0_1px_rgb(0_0_0/0.09),0_8px_20px_-8px_rgb(0_0_0/0.12)] active:scale-[0.99] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
                >
                  <span className="flex items-center justify-between">
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[0.6875rem] font-medium tabular-nums text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">Topic {chapterNumber(section.order)}</span>
                    <IconArrowRight size={14} className="text-zinc-300 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100" />
                  </span>
                  <span className="space-y-0.5">
                    <span className="block text-balance text-[0.9375rem] font-medium leading-[1.35] text-zinc-900 dark:text-zinc-100">{section.title}</span>
                    <span className="block text-[0.8125rem] text-zinc-500"><span className="tabular-nums">{section.chapters.length}</span> chapters</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="ws-curriculum !mt-12">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
          <h2 className="text-[1rem] font-semibold text-zinc-900 dark:text-zinc-100">Full curriculum</h2>
          <span className="text-[0.8125rem] tabular-nums text-zinc-500">{completed} of {chapters.length} completed</span>
        </div>
        <div className="space-y-10 mt-6">
          {subject.sections.map((section) => {
            const done = section.chapters.filter((chapter) => isChapterCompleted(chapter.id)).length
            return (
              <section key={section.id} id={section.id} aria-labelledby={`topic-${section.id}`} className="space-y-3">
                <div className="flex items-start justify-between gap-4 pb-2 border-b border-zinc-200/60 dark:border-zinc-800/80">
                  <div>
                    <h3 id={`topic-${section.id}`} className="text-base font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">{section.title}</h3>
                    {section.description && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-2xl">{section.description}</p>}
                  </div>
                  <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[0.6875rem] font-medium tabular-nums text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">{done}/{section.chapters.length}</span>
                </div>
                <div className="space-y-0.5">
                  {section.chapters.map((chapter) => {
                    const isComplete = isChapterCompleted(chapter.id)
                    return (
                      <Link key={chapter.id} to="/lessons/$slug" params={{ slug: chapter.slug }} className="group flex items-center justify-between py-2.5 px-3 -mx-3 rounded-xl hover:bg-zinc-100/80 dark:hover:bg-zinc-800/50 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={cn('w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px] transition-colors', isComplete ? 'bg-emerald-500 text-white font-bold' : 'border border-zinc-300 dark:border-zinc-700 text-transparent group-hover:border-zinc-400 dark:group-hover:border-zinc-500')} aria-hidden="true">✓</span>
                          <span className="text-[13.5px] font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-zinc-900 dark:group-hover:text-white truncate transition-colors">{chapter.title}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 ml-4">
                          <span className="text-[0.75rem] tabular-nums text-zinc-400 dark:text-zinc-500 flex items-center gap-1"><IconClock size={12} />{readingMinutes(chapter.readTime)} min</span>
                          <IconArrowRight size={14} className="text-zinc-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

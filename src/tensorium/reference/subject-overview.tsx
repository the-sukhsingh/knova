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

  return (
    <div className="ws-frame ws-overview">
      <div className={cn('ws-course-mast', isMicroprocessor && 'ws-course-mast-microprocessor')} data-subject={subject.id}>
        <header className="ws-course-intro">
          <div className="ws-course-copy space-y-2.5">
            <p className="ws-meta">{subject.sections.length} topics <span aria-hidden="true">/</span> {chapters.length} chapters</p>
            <h1 className="ws-course-title-clean">{subject.title}</h1>
            <p className={cn('text-sm md:text-[15px] leading-relaxed', isMicroprocessor ? 'text-zinc-400 max-w-[52ch]' : '')}>{subject.description}</p>
          </div>
          {isMicroprocessor ? (
            <MicroprocessorHeroPlate />
          ) : (
            <div className="ws-course-plate" aria-hidden="true">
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
        <section className="ws-progress" aria-label="Course progress">
          <div className="ws-progress-copy">
            <span className="ws-meta">Course progress</span>
            <strong>{completed} of {chapters.length} chapters complete</strong>
            {chapters.length > 0 && <progress aria-label="Chapters completed" value={completed} max={chapters.length} />}
          </div>
          {action && (
            <Link className="ws-button ws-primary" to="/lessons/$slug" params={{ slug: action.chapter.slug }}>
              <span>{next ? (completed ? 'Continue' : 'Start') : 'Review'}: {action.chapter.title}</span>
              <IconArrowRight />
            </Link>
          )}
        </section>
      </div>

      {subject.sections.length > 0 && (
        <nav className="ws-map ws-panel" aria-labelledby="course-map-title">
          <h2 id="course-map-title">Course map</h2>
          <ol>
            {subject.sections.map((section) => (
              <li key={section.id}>
                <Link to="/lessons/$slug" params={{ slug: subject.slug }} hash={section.id}>
                  <div className="ws-map-card-head">
                    <span className="ws-map-number ws-mono">Topic {chapterNumber(section.order)}</span>
                    <IconArrowRight size={14} className="ws-map-arrow" />
                  </div>
                  <div className="ws-map-title"><strong>{section.title}</strong><small>{section.chapters.length} chapters</small></div>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="ws-curriculum">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 font-mono">Full Curriculum</h2>
          <span className="text-xs font-mono text-zinc-400">{completed} of {chapters.length} completed</span>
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
                  <span className="shrink-0 text-xs font-mono text-zinc-400 dark:text-zinc-500 pt-0.5">{done}/{section.chapters.length}</span>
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
                          <span className="text-xs font-mono text-zinc-400 dark:text-zinc-500 flex items-center gap-1"><IconClock size={12} />{readingMinutes(chapter.readTime)} min</span>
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

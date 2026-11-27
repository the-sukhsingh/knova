import * as React from 'react'
import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { getChapterBySlug, getSubjectById, getSubjectBySlug, mockSubjects } from '../../data/mock'
import { cn } from '../../lib/utils'
import type { Section, Subject } from '../../types'
import { useProgress } from '../../lib/progress'

// Emil Kowalski Design Engineering motion tokens
const EMIL_EASE_OUT = [0.23, 1, 0.32, 1] as const
const TACTILE_SPRING = { type: 'spring', stiffness: 420, damping: 32 } as const

export function chapterNumber(order: number) {
  return String(order).padStart(2, '0')
}

interface SidebarProps {
  collapsed?: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
}


/**
 * Minimalist category outline icons mapped to chapter types,
 * mirroring the clean iconography in the reference design.
 */
function ChapterTreeIcon({ id, active }: { id: string; active?: boolean }) {
  const strokeClass = active
    ? 'stroke-amber-500 text-amber-500'
    : 'stroke-zinc-400 dark:stroke-zinc-500 group-hover:stroke-zinc-700 dark:group-hover:stroke-zinc-300'

  if (id.includes('program') || id.includes('assembly') || id.includes('instruction')) {
    // Code / Terminal / API icon (similar to Send API / Code)
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    )
  }

  if (id.includes('timing') || id.includes('clock') || id.includes('timer')) {
    // Clock / Frequency pulse icon
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    )
  }

  if (id.includes('interrupt') || id.includes('signal')) {
    // Pulse / Zap icon
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    )
  }

  if (id.includes('memory') || id.includes('dma') || id.includes('ram') || id.includes('data')) {
    // Database / Storage / RAM icon
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    )
  }

  if (id.includes('pin') || id.includes('port') || id.includes('ppi') || id.includes('usart')) {
    // Webhook / Node / Peripheral connection icon (matching reference webhook icon)
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
      </svg>
    )
  }

  if (id.includes('circle') || id.includes('ellipse')) {
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    )
  }

  if (id.includes('dda') || id.includes('bresenham') || id.includes('line')) {
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="4" y1="19" x2="20" y2="5" />
        <circle cx="4" cy="19" r="2" />
        <circle cx="20" cy="5" r="2" />
      </svg>
    )
  }

  if (id.includes('fill') || id.includes('color') || id.includes('crt') || id.includes('raster') || id.includes('video') || id.includes('file') || id.includes('viewing') || id.includes('clipping') || id.includes('transform')) {
    return (
      <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    )
  }

  // Atom / Architecture core icon (similar to React Email supported icon in reference)
  return (
    <svg className={cn('w-3.5 h-3.5 shrink-0 transition-colors', strokeClass)} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(30 12 12)" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)" />
    </svg>
  )
}

interface SectionChapterTreeProps {
  section: Section
  currentChapterId?: string
  subjectId: string
  onNavigate?: () => void
}

/**
 * SectionChapterTree
 *
 * Renders a unified SVG tree branch for the entire chapter group.
 * Features a continuous vertical trunk line and smooth L-shaped branches.
 * When a chapter is active, the vertical trunk highlights in amber from the top
 * down ONLY till the active chapter, and turns smoothly into the active L-branch.
 * The trunk line below the active chapter remains neutral gray.
 */
function SectionChapterTree({ section, currentChapterId, subjectId, onNavigate }: SectionChapterTreeProps) {
  const { isChapterCompleted } = useProgress()
  const shouldReduceMotion = useReducedMotion()
  const containerRef = React.useRef<HTMLDivElement>(null)

  // Track vertical centers of each chapter row
  const [positions, setPositions] = React.useState<number[]>(() =>
    section.chapters.map((_, i) => i * 32 + 15)
  )

  // Measure exact pixel centers of each item
  React.useLayoutEffect(() => {
    if (!containerRef.current) return
    const links = containerRef.current.querySelectorAll<HTMLElement>('[data-chapter-item]')
    if (links.length === 0) return
    const centers: number[] = []
    links.forEach((link) => {
      centers.push(link.offsetTop + link.offsetHeight / 2)
    })
    setPositions(centers)
  }, [section.chapters])

  React.useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver(() => {
      const links = containerRef.current?.querySelectorAll<HTMLElement>('[data-chapter-item]')
      if (!links || links.length === 0) return
      const centers: number[] = []
      links.forEach((link) => {
        centers.push(link.offsetTop + link.offsetHeight / 2)
      })
      setPositions(centers)
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  const activeIndex = section.chapters.findIndex((ch) => ch.id === currentChapterId)
  const lastY = positions[positions.length - 1] ?? section.chapters.length * 32
  const activeY = activeIndex >= 0 ? positions[activeIndex] : undefined

  return (
    <div ref={containerRef} className="relative ml-2 pl-4 mt-0.5 space-y-0.5">
      {/* Full SVG for the whole chapter group */}
      <svg
        className="absolute left-0 top-0 w-4 h-full pointer-events-none overflow-visible"
        aria-hidden="true"
      >
        {/* Base Inactive Tree: vertical trunk down to last item + all L-branches */}
        <path
          d={`M 6 0 V ${lastY - 4} ${positions
            .map((y) => `M 6 ${Math.max(0, y - 6)} Q 6 ${y} 12 ${y} H 16`)
            .join(' ')}`}
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-zinc-200/90 dark:text-zinc-800"
          fill="none"
        />

        {/* Active Highlight Path: trunk line from top ONLY till active tab + L-branch */}
        {activeY !== undefined && (
          <motion.path
            key={`active-trunk-${activeY}`}
            d={`M 6 0 V ${Math.max(0, activeY - 6)} Q 6 ${activeY} 12 ${activeY} H 16`}
            stroke="#f59e0b"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            initial={shouldReduceMotion ? false : { pathLength: 0.6, opacity: 0.8 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              duration: 0.22,
              ease: EMIL_EASE_OUT,
            }}
          />
        )}
      </svg>

      {/* Chapter Links with Emil Kowalski Stagger Cascade */}
      {section.chapters.map((chapter, index) => {
        const isActive = currentChapterId === chapter.id

        return (
          <motion.div
            key={chapter.id}
            data-chapter-item
            initial={shouldReduceMotion ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.18,
              delay: shouldReduceMotion ? 0 : Math.min(index * 0.025, 0.15),
              ease: EMIL_EASE_OUT,
            }}
            className="relative"
          >
            <Link
              to="/lessons/$slug"
              params={{ slug: chapter.slug }}
              onClick={onNavigate}
              className={cn(
                'relative flex items-center justify-between gap-2 py-1.5 pl-2 pr-1.5 text-xs rounded group cursor-pointer min-h-[30px] active:scale-[0.985] transition-transform duration-100 ease-out',
                isActive
                  ? 'text-zinc-900 dark:text-zinc-100 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50'
              )}
            >
              {/* Shared layout active indicator pill */}
              {isActive && (
                <motion.div
                  layoutId="active-chapter-pill"
                  className="absolute inset-0 rounded bg-amber-500/10 dark:bg-amber-500/15 pointer-events-none"
                  transition={TACTILE_SPRING}
                />
              )}

              <div className="flex items-center gap-2 min-w-0 relative z-10">
                {/* Outline Icon */}
                {isChapterCompleted(chapter.id) ? <span className="chapter-read-check" aria-label="Read">✓</span> : <ChapterTreeIcon id={chapter.id} active={isActive} />}

                {/* Chapter Title */}
                <span
                  className={cn(
                    'truncate leading-relaxed transition-colors',
                    isActive
                      ? 'font-semibold text-zinc-900 dark:text-zinc-100'
                      : 'font-normal text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100'
                  )}
                >
                  {chapter.title}
                </span>
              </div>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}

function IconSidebarToggle({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <line x1="9" y1="3" x2="9" y2="21" />
      {collapsed ? (
        <polyline points="14 10 16 12 14 14" />
      ) : (
        <polyline points="15 10 13 12 15 14" />
      )}
    </svg>
  )
}

function IconChevronsUpDown({ className }: { className?: string }) {
  return (
    <svg
      width={13}
      height={13}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <path d="m7 15 5 5 5-5" />
      <path d="m7 9 5-5 5 5" />
    </svg>
  )
}

function SubjectSwitcher({
  subject,
  shouldReduceMotion,
  onSelectSubject,
}: {
  subject: Subject
  shouldReduceMotion: boolean
  onSelectSubject: (subjectId: string) => void
}) {
  const [open, setOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Current course: ${subject.title}. Click to switch course`}
        className={cn(
          'w-full h-8 px-2 rounded-lg flex items-center justify-between gap-2 border text-left transition-colors cursor-pointer active:scale-[0.985]',
          open
            ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300/80 dark:border-zinc-700'
            : 'bg-white/80 dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70 shadow-2xs'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-5 h-5 rounded-md bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
            {subject.shortTitle}
          </span>
          <span className="truncate text-[12.5px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {subject.title}
          </span>
        </div>
        <IconChevronsUpDown className="text-zinc-400 dark:text-zinc-500" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Available courses"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: 0.16, ease: EMIL_EASE_OUT },
            }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12, ease: EMIL_EASE_OUT } }
            }
            style={{ transformOrigin: 'top left' }}
            className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-lg p-1 space-y-0.5"
          >
            {mockSubjects.map((s) => {
              const isSelected = s.id === subject.id
              return (
                <button
                  key={s.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setOpen(false)
                    onSelectSubject(s.id)
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer active:scale-[0.985]',
                    isSelected
                      ? 'bg-amber-500/10 text-zinc-900 dark:text-zinc-100'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-zinc-100'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'w-5 h-5 rounded-md font-mono text-[10px] font-bold flex items-center justify-center shrink-0',
                        isSelected
                          ? 'bg-amber-500 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                      )}
                    >
                      {s.shortTitle}
                    </span>
                    <div className="min-w-0">
                      <div className={cn('truncate text-xs', isSelected ? 'font-semibold' : 'font-medium')}>
                        {s.title}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                        {s.sections.length} topics · {s.totalChapters} ch
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mr-1" aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Sidebar({ collapsed, onToggleCollapse, onNavigate }: SidebarProps) {
  const shouldReduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname.replace(/\/$/, '') })
  const routeSlug = pathname.split('/')[2]
  const current = getChapterBySlug(routeSlug)
  const subject = getSubjectBySlug(routeSlug) ?? current?.subject ?? mockSubjects[0]
  const { completedChapters } = useProgress()

  // Default all sections to open so the entire syllabus tree is immediately visible and rich
  const [openSections, setOpenSections] = React.useState<Set<string>>(() => {
    return new Set(subject.sections.map((s) => s.id))
  })

  // Open new subject's sections when switching subjects
  React.useEffect(() => {
    setOpenSections(new Set(subject.sections.map((s) => s.id)))
  }, [subject.id])

  // Synchronize when the active chapter route changes
  React.useEffect(() => {
    if (current?.section?.id) {
      setOpenSections((prev) => {
        if (prev.has(current.section.id)) return prev
        const next = new Set(prev)
        next.add(current.section.id)
        return next
      })
    }
  }, [current?.section?.id])

  const toggleSection = (id: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const areAllOpen = openSections.size === subject.sections.length
  const toggleAllSections = () => {
    if (areAllOpen) {
      // Keep only current section open
      const next = new Set<string>()
      if (current?.section?.id) next.add(current.section.id)
      setOpenSections(next)
    } else {
      setOpenSections(new Set(subject.sections.map((s) => s.id)))
    }
  }

  // Calculate total course completion
  const completedCountTotal = subject.sections.reduce((acc, sec) => {
    return (
      acc +
      sec.chapters.filter(
        (ch) =>
          completedChapters.includes(ch.id) ||
          completedChapters.includes(ch.slug)
      ).length
    )
  }, 0)

  return (
    <nav
      className="w-full h-full font-sans select-none flex flex-col"
      aria-label="Course curriculum"
    >
      {/* Redesigned Sticky Sidebar Header: Subject Switcher & Collapse Control */}
      {!collapsed ? (
        <div className="shrink-0 relative z-20 px-3 pt-3.5 pb-3 border-b border-zinc-200/70 dark:border-zinc-800/70">
          <div className="flex items-center gap-1.5">
            <SubjectSwitcher
              subject={subject}
              shouldReduceMotion={Boolean(shouldReduceMotion)}
              onSelectSubject={(targetId) => {
                const nextSubject = getSubjectById(targetId)
                if (nextSubject) navigate({ to: '/lessons/$slug', params: { slug: nextSubject.slug } })
                onNavigate?.()
              }}
            />
            {onToggleCollapse && (
              <button
                type="button"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors shrink-0 active:scale-90"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                onClick={onToggleCollapse}
              >
                <IconSidebarToggle />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="shrink-0 px-2 pt-3.5 pb-3 border-b border-zinc-200/70 dark:border-zinc-800/70 flex flex-col items-center gap-2">
          {onToggleCollapse && (
            <button
              type="button"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors active:scale-90"
              aria-label="Expand sidebar"
              title="Expand sidebar"
              onClick={onToggleCollapse}
            >
              <IconSidebarToggle collapsed />
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleCollapse?.()}
            className="w-8 h-8 rounded-lg bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 font-mono text-[10.5px] font-bold flex items-center justify-center shadow-2xs transition-transform active:scale-95"
            title={`${subject.title} — Expand to switch course`}
            aria-label={`${subject.title}, expand sidebar to switch course`}
          >
            {subject.shortTitle}
          </button>
        </div>
      )}

      {/* Scrollable Curriculum Tree Body */}
      <div
        className={cn(
          'flex-1 overflow-y-auto scrollbar-none flex flex-col justify-between',
          collapsed ? 'px-2 py-3' : 'px-3 pt-3 pb-5'
        )}
      >
        {/* If collapsed: compact view */}
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            {subject.sections.map((section, sIdx) => {
              const isActive = current?.section?.id === section.id
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => {
                    onToggleCollapse?.()
                    toggleSection(section.id)
                  }}
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-semibold transition-colors active:scale-95',
                    isActive
                      ? 'bg-amber-500 text-white'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  )}
                  title={section.title}
                >
                  {chapterNumber(section.order || sIdx + 1)}
                </button>
              )
            })}
          </div>
        ) : (
          /* Full Tree Structure matching the attached reference design */
          <div>
            {/* Subtle Modules sub-header */}
            <div className="flex items-center justify-between px-1 mb-2.5">
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                Modules
              </span>
              <button
                type="button"
                onClick={toggleAllSections}
                className="text-[11px] font-medium text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 px-1.5 py-0.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors whitespace-nowrap active:scale-95"
                title={areAllOpen ? 'Collapse all sections' : 'Expand all sections'}
              >
                {areAllOpen ? 'Collapse all' : 'Expand all'}
              </button>
            </div>

            <div className="space-y-4">
            {subject.sections.map((section, sIdx) => {
              const isOpen = openSections.has(section.id)
              const isSectionActive = current?.section?.id === section.id
              const completedCount = section.chapters.filter(
                (ch) =>
                  completedChapters.includes(ch.id) ||
                  completedChapters.includes(ch.slug)
              ).length

              return (
                <div key={section.id} className="relative">
                  {/* Section Header */}
                  <div className="relative flex items-center group">
                    {/* Left Vertical Amber Accent Bar (Shown when section contains active chapter) */}
                    <span
                      className={cn(
                        'absolute -left-3.5 sm:-left-2 top-2 w-1 h-4 rounded-full transition-all shrink-0',
                        isSectionActive
                          ? 'bg-amber-500 opacity-100 scale-100'
                          : isOpen
                          ? 'bg-zinc-300 dark:bg-zinc-700 opacity-40 scale-100'
                          : 'opacity-0 scale-75'
                      )}
                      aria-hidden="true"
                    />

                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className={cn(
                        'text-left w-full py-1.5 rounded-md text-xs font-semibold tracking-tight cursor-pointer flex items-center justify-between gap-1.5 active:scale-[0.985] transition-transform duration-100 ease-out',
                        isSectionActive
                          ? 'text-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      )}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {/* Mono module index e.g. 01 */}
                        <span className="font-mono text-[11px] font-medium text-zinc-400 dark:text-zinc-500 shrink-0">
                          {chapterNumber(section.order || sIdx + 1)}
                        </span>
                        {/* Chevron indicator rotating when open */}
                        <svg
                          className={cn(
                            'w-3 h-3 shrink-0 text-zinc-400 transition-transform duration-200 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
                            isOpen ? 'rotate-90 text-zinc-600 dark:text-zinc-300' : ''
                          )}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                        {/* Section title */}
                        <span className="truncate text-[12.5px]">{section.title}</span>
                      </div>

                      {/* Chapter count badge e.g. 0/7 */}
                      <span className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800/80 px-1.5 py-0.5 rounded shrink-0">
                        {completedCount}/{section.chapters.length}
                      </span>
                    </button>
                  </div>

                  {/* Branch Tree Hierarchy under expanded Section with Emil Kowalski Height & Opacity Transition */}
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key={`section-tree-${section.id}`}
                        initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                        animate={{
                          height: 'auto',
                          opacity: 1,
                          transition: {
                            height: { duration: 0.22, ease: EMIL_EASE_OUT },
                            opacity: { duration: 0.18, ease: 'easeOut' },
                          },
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                          transition: {
                            height: { duration: 0.18, ease: EMIL_EASE_OUT },
                            opacity: { duration: 0.12, ease: 'easeIn' },
                          },
                        }}
                        className="overflow-hidden"
                      >
                        <SectionChapterTree
                          section={section}
                          currentChapterId={current?.chapter?.id}
                          subjectId={subject.id}
                          onNavigate={onNavigate}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
            </div>
          </div>
        )}

        {/* Curriculum Progress Overview Card at bottom */}
        {!collapsed && (
          <div className="mt-8 pt-4 border-t border-zinc-100 dark:border-zinc-800/70">
            <div className="p-3 rounded-lg bg-zinc-50/80 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300">Course Progress</span>
                <span className="font-mono text-zinc-500 dark:text-zinc-400 text-[10.5px]">
                  {completedCountTotal} / {subject.totalChapters}
                </span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <motion.div
                  className="bg-amber-500 h-full rounded-full"
                  initial={false}
                  animate={{
                    width: `${Math.round((completedCountTotal / (subject.totalChapters || 1)) * 100)}%`,
                  }}
                  transition={{ duration: 0.35, ease: EMIL_EASE_OUT }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500 pt-0.5 font-medium">
                <span>{subject.sections.length} Modules</span>
                <span>{subject.totalChapters} Lessons</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}


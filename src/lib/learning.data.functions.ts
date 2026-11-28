import { createServerFn } from '@tanstack/react-start'
import { lessons as starterLessons, type Lesson } from '#/data/lessons'
import { createSupabaseServerClient } from '#/lib/supabase/server'
import { isSimulation, simulatedLeaderboard } from '#/lib/simulation.server'

type RawSection = Lesson['sections'][number]
type RawLesson = {
  id: string
  slug: string
  title: string
  subject: string
  level: string
  read_minutes: number
  summary: string
  active_revision: null | {
    id: string
    version: number
    content: { sections?: RawSection[] } | null
    sources: Array<{ label: string; source_type: string; url: string; position: number }>
  }
}

function validSections(value: unknown): value is RawSection[] {
  if (!Array.isArray(value) || value.length === 0) return false
  return value.every((item) => {
    if (typeof item !== 'object' || item === null || !('kind' in item) || typeof item.kind !== 'string') return false
    if (item.kind === 'quiz') return 'prompt' in item && typeof item.prompt === 'string' && 'answer' in item && typeof item.answer === 'string'
    return ['paragraph', 'heading', 'callout'].includes(item.kind) && 'text' in item && typeof item.text === 'string'
  })
}

function normalizeLesson(row: RawLesson, stats?: { helpful_percent: number; edit_count: number }, contributorName?: string): Lesson | null {
  const revision = row.active_revision
  const sections = revision?.content?.sections
  if (!revision || !validSections(sections)) return null
  const starter = starterLessons.find((lesson) => lesson.slug === row.slug)
  return {
    revisionId: revision.id,
    slug: row.slug,
    title: row.title,
    subject: row.subject,
    level: row.level,
    readMinutes: row.read_minutes,
    summary: row.summary,
    helpfulPercent: stats?.helpful_percent ?? 0,
    revisionCount: stats?.edit_count ?? Math.max(revision.version - 1, 0),
    contributor: contributorName ?? starter?.contributor ?? 'Commonroom editors',
    accent: starter?.accent ?? 'citrus',
    experiment: starter?.experiment,
    sections,
    sources: (revision.sources ?? []).sort((a, b) => a.position - b.position).map((source) => ({ label: source.label, href: source.url, type: source.source_type })),
  }
}

export const getPublishedLessons = createServerFn({ method: 'GET' }).handler(async () => {
  const supabase = createSupabaseServerClient()
  if (!supabase) return { lessons: starterLessons, source: 'starter' as const }

  const [{ data, error }, { data: statRows }, { data: creditRows }] = await Promise.all([
    supabase.from('lessons').select('id, slug, title, subject, level, read_minutes, summary, active_revision:lesson_revisions!lessons_active_revision_fk(id, version, content, sources(label, source_type, url, position))').not('active_revision_id', 'is', null).order('created_at'),
    supabase.rpc('get_public_lesson_stats'),
    supabase.rpc('get_public_lesson_credits'),
  ])
  if (error || !data?.length) return { lessons: starterLessons, source: 'starter' as const }

  const stats = new Map((statRows ?? []).map((row) => [row.lesson_id, row]))
  const credits = new Map((creditRows ?? []).map((row) => [row.lesson_id, row.contributor_name]))
  const normalized = (data as unknown as RawLesson[]).map((row) => normalizeLesson(row, stats.get(row.id), credits.get(row.id))).filter((lesson): lesson is Lesson => Boolean(lesson))
  if (!normalized.length) return { lessons: starterLessons, source: 'starter' as const }

  const bySlug = new Map(normalized.map((lesson) => [lesson.slug, lesson]))
  for (const starter of starterLessons) {
    if (!bySlug.has(starter.slug)) bySlug.set(starter.slug, starter)
  }
  return { lessons: [...bySlug.values()], source: 'supabase' as const }
})

export const getPublishedLesson = createServerFn({ method: 'GET' })
  .validator((slug: string) => {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) throw new Error('Invalid lesson.')
    return slug
  })
  .handler(async ({ data: slug }) => {
    const supabase = createSupabaseServerClient()
    if (!supabase) return starterLessons.find((lesson) => lesson.slug === slug) ?? null

    const { data, error } = await supabase.from('lessons')
      .select('id, slug, title, subject, level, read_minutes, summary, active_revision:lesson_revisions!lessons_active_revision_fk(id, version, content, sources(label, source_type, url, position))')
      .eq('slug', slug).not('active_revision_id', 'is', null).maybeSingle()
    if (error || !data) return starterLessons.find((lesson) => lesson.slug === slug) ?? null
    const [{ data: statRows }, { data: creditRows }] = await Promise.all([
      supabase.rpc('get_public_lesson_stats'),
      supabase.rpc('get_public_lesson_credits'),
    ])
    const stats = statRows?.find((row) => row.lesson_id === data.id)
    const contributorName = creditRows?.find((row) => row.lesson_id === data.id)?.contributor_name
    return normalizeLesson(data as unknown as RawLesson, stats, contributorName)
      ?? starterLessons.find((lesson) => lesson.slug === slug)
      ?? null
  })

export type LeaderboardEntry = {
  rank_position: number
  display_name: string
  avatar_url: string | null
  points: number
  accepted_suggestions: number
  reviews_completed: number
}

export const getContributorLeaderboard = createServerFn({ method: 'GET' }).handler(async () => {
  if (isSimulation()) return simulatedLeaderboard() as LeaderboardEntry[]
  const supabase = createSupabaseServerClient()
  if (!supabase) return [] as LeaderboardEntry[]
  const { data, error } = await supabase.rpc('get_public_contributor_leaderboard')
  if (error || !data) return [] as LeaderboardEntry[]
  return data as LeaderboardEntry[]
})

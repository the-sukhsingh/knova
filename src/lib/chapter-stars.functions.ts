import { createServerFn } from '@tanstack/react-start'
import { createSupabaseServerClient } from './supabase/server'
import { getExtendedContentFlags } from './flagsmith.server'
import { isSimulation, simulatedStars, toggleSimulatedStar } from './simulation.server'

export type PatcherStarEntry = {
  authorId: string
  displayName: string
  patchCount: number
  starsEarned: number
}

export type ChapterStarSummary = {
  enabled: boolean
  totalStars: number
  userStarred: boolean
  uniquePatchers: number
  patchers: PatcherStarEntry[]
}

const validSlug = (slug: string) => {
  if (typeof slug !== 'string' || !/^[a-z0-9-]{1,80}$/.test(slug)) {
    throw new Error('Invalid lesson')
  }
  return slug
}

export const getChapterStars = createServerFn({ method: 'GET' })
  .validator(validSlug)
  .handler(async ({ data: slug }): Promise<ChapterStarSummary> => {
    if (isSimulation()) return simulatedStars(slug)
    const client = createSupabaseServerClient()
    const claims = client && (await client.auth.getClaims())
    const userId = claims && !claims.error ? claims.data?.claims?.sub : undefined
    const flags = await getExtendedContentFlags(userId ?? 'anonymous-reader')

    if (!client) {
      return {
        enabled: flags.starsEnabled,
        totalStars: 0,
        userStarred: false,
        uniquePatchers: 0,
        patchers: [],
      }
    }

    const { data, error } = await client.rpc('get_chapter_star_summary', {
      p_lesson_slug: slug,
    })

    if (error || !Array.isArray(data) || !data[0]) {
      return {
        enabled: flags.starsEnabled,
        totalStars: 0,
        userStarred: false,
        uniquePatchers: 0,
        patchers: [],
      }
    }

    const row = data[0] as {
      total_stars: number | string
      user_starred: boolean
      unique_patchers: number | string
      patchers: PatcherStarEntry[] | null
    }

    return {
      enabled: flags.starsEnabled,
      totalStars: Number(row.total_stars ?? 0),
      userStarred: Boolean(row.user_starred),
      uniquePatchers: Number(row.unique_patchers ?? 0),
      patchers: Array.isArray(row.patchers) ? row.patchers : [],
    }
  })

export const toggleChapterStar = createServerFn({ method: 'POST' })
  .validator(validSlug)
  .handler(async ({ data: slug }) => {
    if (isSimulation()) {
      const next = toggleSimulatedStar(slug)
      return { status: 'saved' as const, starred: next.userStarred, totalStars: next.totalStars }
    }
    const client = createSupabaseServerClient()
    if (!client) return { status: 'not-configured' as const }
    const { data: claims, error: authError } = await client.auth.getClaims()
    const userId = claims?.claims?.sub
    if (authError || !userId) return { status: 'sign-in' as const }

    const flags = await getExtendedContentFlags(userId)
    if (!flags.starsEnabled) return { status: 'disabled' as const }

    const { data, error } = await client.rpc('toggle_chapter_star', {
      p_lesson_slug: slug,
    })
    if (error || !Array.isArray(data) || !data[0]) {
      return { status: 'error' as const }
    }
    const row = data[0] as { starred: boolean; total_stars: number | string }
    return {
      status: 'saved' as const,
      starred: Boolean(row.starred),
      totalStars: Number(row.total_stars ?? 0),
    }
  })

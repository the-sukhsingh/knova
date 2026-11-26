import { createServerFn } from '@tanstack/react-start'
import { createSupabaseServerClient } from '#/lib/supabase/server'

export const getMyProfile = createServerFn({ method: 'GET' }).handler(async () => {
  const supabase = createSupabaseServerClient()
  if (!supabase) return { status: 'not-configured' as const, profile: null }
  const { data: claims, error: authError } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (authError || !userId) return { status: 'sign-in-required' as const, profile: null }

  const { data, error } = await supabase.from('profiles')
    .select('display_name, leaderboard_opt_in')
    .eq('id', userId)
    .maybeSingle()
  if (error || !data) return { status: 'error' as const, profile: null }
  return { status: 'ready' as const, profile: data }
})

type ProfileInput = { displayName: string; leaderboardOptIn: boolean }

export const updateMyProfile = createServerFn({ method: 'POST' })
  .validator((input: ProfileInput) => {
    const displayName = input.displayName.trim()
    if (displayName.length < 2 || displayName.length > 40) throw new Error('Display names must be 2 to 40 characters.')
    if (/[\u0000-\u001f\u007f]/.test(displayName)) throw new Error('Display name contains unsupported characters.')
    if (typeof input.leaderboardOptIn !== 'boolean') throw new Error('Choose whether to appear on the leaderboard.')
    return { displayName, leaderboardOptIn: input.leaderboardOptIn }
  })
  .handler(async ({ data }) => {
    const supabase = createSupabaseServerClient()
    if (!supabase) return { status: 'not-configured' as const }
    const { data: claims, error: authError } = await supabase.auth.getClaims()
    const userId = claims?.claims?.sub
    if (authError || !userId) return { status: 'sign-in-required' as const }

    const { error } = await supabase.from('profiles').update({
      display_name: data.displayName,
      leaderboard_opt_in: data.leaderboardOptIn,
    }).eq('id', userId)
    if (error) return { status: 'error' as const }
    return { status: 'saved' as const }
  })

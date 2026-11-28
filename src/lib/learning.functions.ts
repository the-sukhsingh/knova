import { createServerFn } from '@tanstack/react-start'
import { createSupabaseServerClient } from '#/lib/supabase/server'
import { isSimulation } from '#/lib/simulation.server'

type FeedbackInput = {
  lessonSlug: string
  revisionId: string
  rating: number
}

type ProposalInput = {
  lessonSlug: string
  kind: string
  note: string
}

export const submitLessonFeedback = createServerFn({ method: 'POST' })
  .validator((input: FeedbackInput) => {
    if (!/^[a-z0-9-]{1,80}$/.test(input.lessonSlug)) throw new Error('Invalid lesson.')
    if (!/^[0-9a-f-]{36}$/i.test(input.revisionId)) throw new Error('Invalid lesson revision.')
    if (input.rating !== 1 && input.rating !== -1) throw new Error('Choose a feedback rating.')
    return input
  })
  .handler(async ({ data }) => {
    if (isSimulation()) return { status: 'saved' as const }
    const supabase = createSupabaseServerClient()
    if (!supabase) return { status: 'not-configured' as const }

    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
    const userId = claimsData?.claims?.sub
    if (claimsError || !userId) return { status: 'sign-in-required' as const }

    const { error } = await supabase.rpc('submit_lesson_feedback', {
      p_lesson_slug: data.lessonSlug,
      p_revision_id: data.revisionId,
      p_rating: data.rating,
    })
    if (error) return { status: 'error' as const, message: 'Your response could not be saved. Please try again.' }
    return { status: 'saved' as const }
  })

export const submitLessonProposal = createServerFn({ method: 'POST' })
  .validator((input: ProposalInput) => {
    if (!/^[a-z0-9-]{1,80}$/.test(input.lessonSlug)) throw new Error('Invalid lesson.')
    if (input.kind.length > 80) throw new Error('Choose a shorter proposal type.')
    if (input.note.trim().length < 12 || input.note.length > 800) throw new Error('Suggestions must be between 12 and 800 characters.')
    return { ...input, note: input.note.trim() }
  })
  .handler(async ({ data }) => {
    const supabase = createSupabaseServerClient()
    if (!supabase) return { status: 'not-configured' as const }

    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
    const userId = claimsData?.claims?.sub
    if (claimsError || !userId) return { status: 'sign-in-required' as const }

    const { error } = await supabase.rpc('submit_lesson_revision', {
      p_lesson_slug: data.lessonSlug,
      p_suggestion_type: data.kind,
      p_note: data.note,
    })
    if (error) return { status: 'error' as const, message: 'Your draft could not be sent. Please try again.' }
    return { status: 'submitted' as const }
  })

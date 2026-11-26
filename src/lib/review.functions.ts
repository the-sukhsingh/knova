import { createServerFn } from '@tanstack/react-start'
import { createSupabaseServerClient } from '#/lib/supabase/server'

export const getRevisionReviewQueue = createServerFn({ method: 'GET' }).handler(async () => {
  const supabase = createSupabaseServerClient()
  if (!supabase) return { status: 'not-configured' as const, suggestions: [] }

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
  if (claimsError || !claimsData?.claims?.sub) return { status: 'sign-in-required' as const, suggestions: [] }

  const { data, error } = await supabase.rpc('get_revision_review_queue')
  if (error?.code === '42501') return { status: 'forbidden' as const, suggestions: [] }
  if (error) return { status: 'error' as const, suggestions: [] }
  return { status: 'ready' as const, suggestions: data ?? [] }
})

type ReviewInput = {
  revisionId: string
  decision: 'accepted' | 'rejected'
  note: string
  publishedContent: { sections: Array<{ kind: string; text?: string; prompt?: string; answer?: string }> } | null
}

export const reviewLessonSuggestion = createServerFn({ method: 'POST' })
  .validator((input: ReviewInput) => {
    if (!/^[0-9a-f-]{36}$/i.test(input.revisionId)) throw new Error('Invalid suggestion.')
    if (input.decision !== 'accepted' && input.decision !== 'rejected') throw new Error('Invalid review decision.')
    if (input.note.length > 800) throw new Error('Review notes must be 800 characters or fewer.')
    if (input.decision === 'accepted') {
      if (!input.publishedContent || !Array.isArray(input.publishedContent.sections) || input.publishedContent.sections.length === 0) throw new Error('Add a complete lesson before publishing.')
      for (const section of input.publishedContent.sections) {
        const kind = section.kind
        if (typeof kind !== 'string' || !['paragraph', 'heading', 'callout', 'quiz'].includes(kind)) throw new Error('Lesson section type is invalid.')
        if (kind === 'quiz') {
          if (typeof section.prompt !== 'string' || !section.prompt.trim() || typeof section.answer !== 'string' || !section.answer.trim()) throw new Error('Quiz sections need a prompt and answer.')
        } else if (typeof section.text !== 'string' || !section.text.trim()) throw new Error('Lesson sections cannot be empty.')
      }
    }
    return { ...input, note: input.note.trim() }
  })
  .handler(async ({ data }) => {
    const supabase = createSupabaseServerClient()
    if (!supabase) return { status: 'not-configured' as const }

    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
    if (claimsError || !claimsData?.claims?.sub) return { status: 'sign-in-required' as const }

    const { error } = await supabase.rpc('review_lesson_suggestion', {
      p_revision_id: data.revisionId,
      p_decision: data.decision,
      p_review_note: data.note || null,
      p_published_content: data.publishedContent,
    })
    if (error?.code === '42501') return { status: 'forbidden' as const }
    if (error) return { status: 'error' as const }
    return { status: 'reviewed' as const }
  })

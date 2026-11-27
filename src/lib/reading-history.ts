export const READING_HISTORY_KEY = 'commonroom:last-read'
export const COMPLETED_CHAPTERS_KEY = 'tensorium_completed_chapters'

export type ReadingHistory = { slug: string; chapterId: string; courseIds: string[] }

export function saveReadingHistory(history: ReadingHistory) {
  try { localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(history)) } catch { /* Reading works without storage. */ }
}

export function readReadingHistory(): { history: ReadingHistory; completedIds: string[] } | null {
  try {
    const history = JSON.parse(localStorage.getItem(READING_HISTORY_KEY) ?? 'null')
    if (!history || typeof history.slug !== 'string' || typeof history.chapterId !== 'string' ||
      !Array.isArray(history.courseIds) || !history.courseIds.every((id: unknown) => typeof id === 'string')) return null
    const completed = JSON.parse(localStorage.getItem(COMPLETED_CHAPTERS_KEY) ?? '[]')
    return { history, completedIds: Array.isArray(completed) ? completed.filter((id): id is string => typeof id === 'string') : [] }
  } catch { return null }
}

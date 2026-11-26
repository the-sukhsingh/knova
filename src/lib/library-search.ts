export type LibrarySearch = { subject?: string; q?: string }

export function validateLibrarySearch(search: Record<string, unknown>): LibrarySearch {
  return {
    subject: typeof search.subject === 'string' && search.subject ? search.subject : undefined,
    q: typeof search.q === 'string' && search.q ? search.q : undefined,
  }
}

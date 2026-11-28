import * as React from 'react'
import { mockUser } from '../data/mock'
import { getMyProfile } from '#/lib/profile.functions'

const initialPreferences = {
  displayName: mockUser.name,
  username: mockUser.handle,
  showFormulas: true,
  highlightCode: true,
}

type Preferences = typeof initialPreferences
type PreferencesContext = {
  preferences: Preferences
  savePreferences: (next: Preferences) => boolean
  bookmarkedIds: string[]
  toggleBookmark: (id: string) => boolean
}

const Context = React.createContext<PreferencesContext | null>(null)
const PREFERENCES_KEY = 'tensorium_workspace_preferences'
const BOOKMARKS_KEY = 'tensorium_bookmarked_chapters'

export function WorkspacePreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = React.useState(initialPreferences)
  const [bookmarkedIds, setBookmarkedIds] = React.useState(mockUser.bookmarkedChapters)

  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? '{}')
      setPreferences({
        displayName: typeof saved?.displayName === 'string' ? saved.displayName : initialPreferences.displayName,
        username: typeof saved?.username === 'string' ? saved.username : initialPreferences.username,
        showFormulas: typeof saved?.showFormulas === 'boolean' ? saved.showFormulas : true,
        highlightCode: typeof saved?.highlightCode === 'boolean' ? saved.highlightCode : true,
      })
    } catch {
      // Keep the default preferences when browser storage is unavailable.
    }

    function readBookmarks(value: string | null) {
      try {
        const saved = JSON.parse(value ?? 'null')
        setBookmarkedIds(Array.isArray(saved)
          ? saved.filter((id): id is string => typeof id === 'string')
          : mockUser.bookmarkedChapters)
      } catch {
        // Keep the previous list if stored data is unreadable.
      }
    }

    try {
      readBookmarks(localStorage.getItem(BOOKMARKS_KEY))
    } catch {
      // Keep bookmarks usable for this session.
    }

    function syncBookmarks(event: StorageEvent) {
      if (event.key === BOOKMARKS_KEY) readBookmarks(event.newValue)
    }

    // Signed-in readers see their account name, not the local placeholder.
    let cancelled = false
    getMyProfile()
      .then((result) => {
        const name = result.status === 'ready' ? result.profile?.display_name?.trim() : ''
        if (!cancelled && name) setPreferences((current) => ({ ...current, displayName: name }))
      })
      .catch(() => {})

    window.addEventListener('storage', syncBookmarks)
    return () => {
      cancelled = true
      window.removeEventListener('storage', syncBookmarks)
    }
  }, [])

  function savePreferences(next: Preferences) {
    setPreferences(next)
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next))
      return true
    } catch {
      return false
    }
  }

  function toggleBookmark(id: string) {
    const next = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id]

    setBookmarkedIds(next)
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next))
      return true
    } catch {
      return false
    }
  }

  return (
    <Context.Provider value={{ preferences, savePreferences, bookmarkedIds, toggleBookmark }}>
      {children}
    </Context.Provider>
  )
}

export function useWorkspacePreferences() {
  const context = React.useContext(Context)
  if (!context) throw new Error('Workspace preferences require WorkspacePreferencesProvider')
  return context
}

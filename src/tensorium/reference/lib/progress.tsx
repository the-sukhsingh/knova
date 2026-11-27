import * as React from 'react'
import { mockUser } from '../data/mock'

export interface ProgressContextValue {
  completedChapters: string[]
  isChapterCompleted: (chapterId: string) => boolean
  toggleChapterCompleted: (chapterId: string) => boolean
  markChapterCompleted: (chapterId: string) => void
  markChapterIncomplete: (chapterId: string) => void
}

const STORAGE_KEY = 'tensorium_completed_chapters'

const ProgressContext = React.createContext<ProgressContextValue | null>(null)

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [completedChapters, setCompletedChapters] = React.useState<string[]>(mockUser.completedChapters)
  const [isHydrated, setIsHydrated] = React.useState(false)

  // Initialize from localStorage after client mounts
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setCompletedChapters(parsed)
        }
      } else {
        // Seed initial completed chapters in localStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser.completedChapters))
      }
    } catch {
      // ignore JSON parse or localStorage access errors
    }
    setIsHydrated(true)
  }, [])

  // Keep localStorage updated when state changes after initial hydration
  React.useEffect(() => {
    if (!isHydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedChapters))
    } catch {
      // ignore localStorage quota errors
    }
  }, [completedChapters, isHydrated])

  // Cross-tab synchronization
  React.useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue)
          if (Array.isArray(parsed)) {
            setCompletedChapters(parsed)
          }
        } catch {
          // ignore
        }
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const isChapterCompleted = React.useCallback(
    (chapterId: string) => {
      return completedChapters.includes(chapterId)
    },
    [completedChapters]
  )

  const markChapterCompleted = React.useCallback((chapterId: string) => {
    setCompletedChapters((prev) => (prev.includes(chapterId) ? prev : [...prev, chapterId]))
  }, [])

  const markChapterIncomplete = React.useCallback((chapterId: string) => {
    setCompletedChapters((prev) => prev.filter((id) => id !== chapterId))
  }, [])

  const toggleChapterCompleted = React.useCallback(
    (chapterId: string): boolean => {
      const isCurrentlyCompleted = completedChapters.includes(chapterId)
      const willBeCompleted = !isCurrentlyCompleted
      setCompletedChapters((prev) => {
        if (willBeCompleted) {
          return prev.includes(chapterId) ? prev : [...prev, chapterId]
        } else {
          return prev.filter((id) => id !== chapterId)
        }
      })
      return willBeCompleted
    },
    [completedChapters]
  )

  const value = React.useMemo(
    () => ({
      completedChapters,
      isChapterCompleted,
      toggleChapterCompleted,
      markChapterCompleted,
      markChapterIncomplete,
    }),
    [
      completedChapters,
      isChapterCompleted,
      toggleChapterCompleted,
      markChapterCompleted,
      markChapterIncomplete,
    ]
  )

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressContextValue {
  const ctx = React.useContext(ProgressContext)
  if (!ctx) {
    return {
      completedChapters: mockUser.completedChapters,
      isChapterCompleted: (id) => mockUser.completedChapters.includes(id),
      toggleChapterCompleted: () => false,
      markChapterCompleted: () => {},
      markChapterIncomplete: () => {},
    }
  }
  return ctx
}

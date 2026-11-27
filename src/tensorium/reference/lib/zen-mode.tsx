import * as React from 'react'

interface ZenModeContextType {
  zenMode: boolean
  setZenMode: React.Dispatch<React.SetStateAction<boolean>>
  toggleZenMode: () => void
}

const ZenModeContext = React.createContext<ZenModeContextType | undefined>(undefined)

export function ZenModeProvider({ children }: { children: React.ReactNode }) {
  const [zenMode, setZenMode] = React.useState(false)

  const toggleZenMode = React.useCallback(() => {
    setZenMode((prev) => !prev)
  }, [])

  // Global keyboard shortcuts: 'z' to toggle Zen mode, 'Escape' to exit
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Don't trigger if user is typing in an input, textarea, or contentEditable
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.closest('dialog[open]')
      ) {
        return
      }

      if (e.key === 'z' || e.key === 'Z') {
        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          e.preventDefault()
          toggleZenMode()
        }
      } else if (e.key === 'Escape' && zenMode) {
        e.preventDefault()
        setZenMode(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [zenMode, toggleZenMode])

  return (
    <ZenModeContext.Provider value={{ zenMode, setZenMode, toggleZenMode }}>
      {children}
    </ZenModeContext.Provider>
  )
}

export function useZenMode() {
  const context = React.useContext(ZenModeContext)
  if (!context) {
    throw new Error('useZenMode must be used within a ZenModeProvider')
  }
  return context
}

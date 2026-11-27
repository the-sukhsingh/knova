import { Link } from '@tanstack/react-router'
import { useTheme } from '../../lib/theme'
import { useZenMode } from '../../lib/zen-mode'
import { useWorkspacePreferences } from '../../lib/workspace-preferences'
import {
  IconMenu,
  IconSearch,
  IconThemeSun,
  IconThemeMoon,
  IconZen,
} from '../ui/icons'

interface FloatingControlsProps {
  onOpenCommand: () => void
  onToggleMobileMenu: () => void
}

export function FloatingControls({ onOpenCommand, onToggleMobileMenu }: FloatingControlsProps) {
  const { theme, toggleTheme } = useTheme()
  const { toggleZenMode } = useZenMode()
  const { preferences } = useWorkspacePreferences()

  return (
    <>
      {/* Mobile-only floating drawer trigger at top-left (hidden on lg+ where rail is visible) */}
      <div className="fixed top-3.5 left-4 z-30 lg:hidden font-sans">
        <button
          type="button"
          className="h-9 w-9 rounded-xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100/90 dark:hover:bg-zinc-800/90 flex items-center justify-center shadow-xs transition-colors active:scale-95"
          aria-label="Open curriculum navigation"
          onClick={onToggleMobileMenu}
        >
          <IconMenu size={17} />
        </button>
      </div>

      {/* Floating top-right utility dock */}
      <div
        className="fixed top-3.5 right-4 z-30 flex items-center gap-0.5 p-1 rounded-xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md shadow-xs font-sans"
        role="toolbar"
        aria-label="Workspace controls"
      >
        {/* Search Trigger */}
        <button
          type="button"
          className="h-7 px-2 rounded-lg flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-95"
          aria-label="Search curriculum"
          title="Search chapters (Ctrl K)"
          onClick={onOpenCommand}
        >
          <IconSearch size={14} />
          <span className="hidden sm:inline font-medium text-[11.5px]">Search</span>
          <kbd className="hidden md:inline-flex items-center font-mono text-[10px] px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 text-zinc-400 dark:text-zinc-500">
            Ctrl K
          </kbd>
        </button>

        <div className="w-px h-3.5 bg-zinc-200/80 dark:bg-zinc-800 mx-0.5" aria-hidden="true" />

        {/* Focus Mode Toggle */}
        <button
          type="button"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-90"
          aria-label="Toggle focus mode"
          title="Focus mode (Z)"
          onClick={toggleZenMode}
        >
          <IconZen size={14.5} />
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-90"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? <IconThemeSun size={14.5} /> : <IconThemeMoon size={14.5} />}
        </button>

        <div className="w-px h-3.5 bg-zinc-200/80 dark:bg-zinc-800 mx-0.5" aria-hidden="true" />

        {/* User Profile / Settings Link */}
        <Link
          to="/profile"
          className="h-7 px-1.5 rounded-lg flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-95"
          aria-label={`${preferences.displayName}, open settings`}
          title={`${preferences.displayName} · Settings`}
        >
          <span className="w-5 h-5 rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 flex items-center justify-center text-[10px] font-semibold shrink-0">
            {preferences.displayName.slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden sm:inline font-medium text-[11.5px] max-w-[96px] truncate">
            {preferences.displayName}
          </span>
        </Link>
      </div>
    </>
  )
}


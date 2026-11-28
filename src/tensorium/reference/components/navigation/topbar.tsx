import { Link } from '@tanstack/react-router'
import { PencilLine, X } from 'lucide-react'
import { editModeStore, useEditModeState } from '#/lib/edit-mode-store'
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
  const editState = useEditModeState()

  return (
    <div className="ws-top-actions ws-floating-actions" role="toolbar" aria-label="Workspace controls">
        <button
          type="button"
          className="ws-mobile-trigger ws-icon-button"
          aria-label="Open curriculum navigation"
          onClick={onToggleMobileMenu}
        >
          <IconMenu size={17} />
        </button>
        {/* Search Trigger */}
        <button
          type="button"
          className="h-7 px-2 rounded-full flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-95"
          aria-label="Search curriculum"
          title="Search chapters (Ctrl K)"
          onClick={onOpenCommand}
        >
          <IconSearch size={14} />
          <span className="hidden sm:inline font-medium text-[11.5px]">Search</span>
          <kbd className="hidden md:inline-flex items-center font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 text-zinc-400 dark:text-zinc-500">
            Ctrl K
          </kbd>
        </button>

        {editState.available && (
          <>
            <div className="w-px h-3.5 bg-zinc-200/80 dark:bg-zinc-800 mx-0.5" aria-hidden="true" />
            <button
              type="button"
              className={`h-7 px-2 rounded-full flex items-center gap-1.5 text-xs font-medium transition-colors active:scale-95 ${
                editState.editMode
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80'
              }`}
              aria-pressed={editState.editMode}
              title="Hover any paragraph or image and click to edit it"
              onClick={editModeStore.toggle}
            >
              {editState.editMode ? <X size={14} strokeWidth={1.75} aria-hidden="true" /> : <PencilLine size={14} strokeWidth={1.75} aria-hidden="true" />}
              <span className="text-[11.5px]">{editState.editMode ? 'Done editing' : 'Edit components'}</span>
            </button>
          </>
        )}

        <div className="w-px h-3.5 bg-zinc-200/80 dark:bg-zinc-800 mx-0.5" aria-hidden="true" />

        {/* Focus Mode Toggle */}
        <button
          type="button"
          className="h-7 w-7 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-90"
          aria-label="Toggle focus mode"
          title="Focus mode (Z)"
          onClick={toggleZenMode}
        >
          <IconZen size={14.5} />
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          className="h-7 w-7 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-90"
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
          className="h-7 pl-1 pr-2.5 rounded-full flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 transition-colors active:scale-95"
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
  )
}


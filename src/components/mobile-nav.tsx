import { Link } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import type { LibrarySearch } from '#/lib/library-search'

export function MobileNav({ librarySearch }: { librarySearch?: LibrarySearch } = {}) {
  return (
    <details className="mobile-navigation" onKeyDown={(event) => {
      if (event.key === 'Escape' && event.currentTarget.open) {
        event.currentTarget.open = false
        event.currentTarget.querySelector('summary')?.focus()
      }
    }}>
      <summary aria-label="Open navigation">
        <Menu className="mobile-menu-open" size={18} absoluteStrokeWidth aria-hidden="true" />
        <X className="mobile-menu-close" size={18} absoluteStrokeWidth aria-hidden="true" />
        <span className="sr-only">Menu</span>
      </summary>
      <nav aria-label="Mobile navigation" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a')) {
          event.currentTarget.closest('details')?.removeAttribute('open')
        }
      }}>
        <Link to="/" search={librarySearch ?? {}} hash="library">Library</Link>
        <a href="/#how-it-works">How it works</a>
        <a href="/#contributors">Contributors</a>
        <Link to="/review">Editor desk</Link>
        <Link to="/admin">Admin</Link>
        <Link to="/profile">Profile</Link>
      </nav>
    </details>
  )
}

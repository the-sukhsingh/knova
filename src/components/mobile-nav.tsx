import { Link } from '@tanstack/react-router'
import { Menu } from 'lucide-react'

export function MobileNav() {
  return (
    <details className="mobile-navigation">
      <summary><Menu size={18} absoluteStrokeWidth aria-hidden="true" /><span className="sr-only">Menu</span></summary>
      <nav aria-label="Mobile navigation" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a')) {
          event.currentTarget.closest('details')?.removeAttribute('open')
        }
      }}>
        <a href="/#library">Library</a>
        <a href="/#how-it-works">How it works</a>
        <a href="/#contributors">Contributors</a>
        <Link to="/review">Editor desk</Link>
        <Link to="/profile">Profile</Link>
      </nav>
    </details>
  )
}

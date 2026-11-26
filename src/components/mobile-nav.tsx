import { Link } from '@tanstack/react-router'
import { Menu } from 'lucide-react'

export function MobileNav() {
  return (
    <details className="mobile-navigation">
      <summary><Menu size={18} /><span>Navigate</span></summary>
      <nav aria-label="Mobile navigation">
        <a href="/#library">Library</a>
        <a href="/#how-it-works">How it works</a>
        <a href="/#contributors">Contributors</a>
        <Link to="/review">Editor desk</Link>
        <Link to="/profile">Profile</Link>
      </nav>
    </details>
  )
}

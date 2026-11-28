import { Link } from '@tanstack/react-router'
import { BookOpenCheck } from 'lucide-react'
import type { LibrarySearch } from '#/lib/library-search'
import { cn } from '#/lib/utils'
import { GoogleSignInButton } from './google-sign-in-button'
import { MobileNav } from './mobile-nav'

type Section = 'library' | 'review' | 'admin' | 'profile'

const linkClass = (active: boolean) =>
  cn(
    'inline-flex h-8 items-center rounded-full px-3 text-[0.8125rem] transition-[background-color,color] duration-150 ease-out',
    active ? 'bg-zinc-100 font-medium text-zinc-900' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900',
  )

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15" aria-label="Commonroom home">
      <span className="flex size-7 items-center justify-center rounded-[0.5625rem] bg-zinc-900 text-white shadow-[0_1px_2px_rgb(0_0_0/0.2),inset_0_1px_0_rgb(255_255_255/0.12)]">
        <BookOpenCheck size={14} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="text-[0.875rem] font-semibold tracking-[-0.01em] text-zinc-900">Commonroom</span>
    </Link>
  )
}

/** Sticky app header shared by every page outside the lesson workspace. */
export function SiteHeader({ active, librarySearch }: { active?: Section; librarySearch?: LibrarySearch }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/80 backdrop-blur-md supports-[backdrop-filter]:bg-white/70">
      <div className="mx-auto flex h-14 w-full max-w-[72rem] items-center gap-6 px-5 sm:px-8">
        <Brand />
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 md:flex">
          <Link to="/" search={librarySearch ?? {}} hash="library" className={linkClass(active === 'library')}>Library</Link>
          <Link to="/review" className={linkClass(active === 'review')}>Editor desk</Link>
          <Link to="/admin" className={linkClass(active === 'admin')}>Admin</Link>
          <Link to="/profile" className={linkClass(active === 'profile')}>Profile</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <MobileNav librarySearch={librarySearch} />
          <GoogleSignInButton />
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200/70">
      <div className="mx-auto flex h-16 w-full max-w-[72rem] items-center justify-between px-5 text-[0.8125rem] text-zinc-500 sm:px-8">
        <span>Commonroom</span>
        <a href="#top" className="rounded-full px-3 py-1.5 transition-colors hover:bg-zinc-100 hover:text-zinc-900">Back to top</a>
      </div>
    </footer>
  )
}

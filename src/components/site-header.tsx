import { Link } from '@tanstack/react-router'
import type { SVGProps } from 'react'
import type { LibrarySearch } from '#/lib/library-search'
import { cn } from '#/lib/utils'
import { GoogleSignInButton } from './google-sign-in-button'
import { MobileNav } from './mobile-nav'

type Section = 'library' | 'how' | 'profile'

/** Knova mark: a single fountain-pen nib. Uses currentColor, 1.75 stroke to sit with 500-weight text. */
export function KnovaMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4', className)}
      {...props}
    >
      <path d="M12 21.25 7.25 11.6 12 2.75l4.75 8.85L12 21.25Z" />
      <path d="M12 21.25v-7.4" />
      <circle cx="12" cy="11.6" r="1.35" />
    </svg>
  )
}

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn('group flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15', className)}
      aria-label="Knova home"
    >
      <KnovaMark className="size-[1.125rem] text-moss transition-transform duration-200 ease-out group-hover:-rotate-12" />
      <span className="font-serif text-[1.375rem] leading-none tracking-[-0.01em] text-zinc-900">Knova</span>
    </Link>
  )
}

const linkClass = (active: boolean) =>
  cn(
    'inline-flex h-8 items-center rounded-full px-3 text-[0.8125rem] transition-[background-color,color] duration-150 ease-out',
    active ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900',
  )

/** Sticky header shared by every page outside the lesson workspace. */
export function SiteHeader({ active, librarySearch }: { active?: Section; librarySearch?: LibrarySearch }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-canvas/85 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/70">
      <div className="mx-auto flex h-14 w-full max-w-[68rem] items-center gap-8 px-5 sm:px-8">
        <Brand />
        <nav aria-label="Main navigation" className="hidden items-center md:flex">
          <Link to="/" search={librarySearch ?? {}} hash="library" className={linkClass(active === 'library')}>Library</Link>
          <a href="/#how-it-works" className={linkClass(active === 'how')}>How edits work</a>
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
      <div className="mx-auto flex w-full max-w-[68rem] flex-wrap items-center justify-between gap-4 px-5 py-8 text-[0.8125rem] text-zinc-500 sm:px-8">
        <Brand />
        <nav aria-label="Footer" className="flex items-center gap-5">
          <a href="/#library" className="transition-colors hover:text-zinc-900">Library</a>
          <a href="/#how-it-works" className="transition-colors hover:text-zinc-900">How edits work</a>
          <a href="/#questions" className="transition-colors hover:text-zinc-900">Questions</a>
        </nav>
        <p className="w-full text-[0.75rem] text-zinc-400 sm:w-auto">Free to read. Written and corrected by readers.</p>
      </div>
    </footer>
  )
}

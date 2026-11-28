import { Link } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import type { LibrarySearch } from '#/lib/library-search'
import { cn } from '#/lib/utils'
import { buttonClass } from '#/components/ui/tokens'

const itemClass =
  'flex h-9 items-center rounded-xl px-3 text-[0.875rem] text-zinc-700 transition-colors duration-100 hover:bg-zinc-100 hover:text-zinc-900'

export function MobileNav({ librarySearch }: { librarySearch?: LibrarySearch } = {}) {
  return (
    <details
      className="group/menu relative md:hidden"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}
    >
      <summary aria-label="Open navigation" className={cn(buttonClass.icon, 'cursor-pointer list-none border border-zinc-200 bg-white [&::-webkit-details-marker]:hidden')}>
        <Menu className="group-open/menu:hidden" size={16} strokeWidth={1.75} aria-hidden="true" />
        <X className="hidden group-open/menu:block" size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="sr-only">Menu</span>
      </summary>
      <nav
        aria-label="Mobile navigation"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) {
            event.currentTarget.closest('details')?.removeAttribute('open')
          }
        }}
        className="absolute right-0 top-[calc(100%+0.5rem)] z-40 grid w-60 origin-top-right gap-0.5 rounded-2xl border border-transparent bg-white p-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_4px_8px_-2px_rgb(0_0_0/0.06),0_16px_32px_-8px_rgb(0_0_0/0.14)] transition-[opacity,transform] duration-150 ease-out starting:scale-[0.97] starting:opacity-0"
      >
        <Link to="/" search={librarySearch ?? {}} hash="library" className={itemClass}>Library</Link>
        <a href="/#how-it-works" className={itemClass}>How it works</a>
        <a href="/#contributors" className={itemClass}>Contributors</a>
        <Link to="/review" className={itemClass}>Editor desk</Link>
        <Link to="/admin" className={itemClass}>Admin</Link>
        <Link to="/profile" className={itemClass}>Profile</Link>
      </nav>
    </details>
  )
}

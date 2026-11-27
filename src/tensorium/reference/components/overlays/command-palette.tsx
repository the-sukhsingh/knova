import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { getAllChaptersFlattened } from '../../data/mock'
import { IconArrowRight, IconSearch } from '../ui/icons'
import { WorkspaceDialog } from './workspace-dialog'

const chapters = getAllChaptersFlattened()

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <WorkspaceDialog open={open} onClose={onClose} title="Search curriculum">
      {open && <SearchChapters onClose={onClose} />}
    </WorkspaceDialog>
  )
}

function SearchChapters({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLUListElement>(null)
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = chapters.filter(({ subject, section, chapter }) => {
    const searchable = `${subject.title} ${section.title} ${chapter.title} ${chapter.summary}`.toLowerCase()
    return terms.every((term) => searchable.includes(term))
  })

  function moveFocus(event: React.KeyboardEvent) {
    if (!['ArrowUp', 'ArrowDown', 'Enter'].includes(event.key)) return
    const links = Array.from(listRef.current?.querySelectorAll('a') ?? [])
    if (event.key === 'Enter') {
      if (event.target === inputRef.current && links[0]) {
        event.preventDefault()
        links[0].click()
      }
      return
    }
    if (!links.length) return

    event.preventDefault()
    const index = links.findIndex((link) => link === event.target)
    if (event.key === 'ArrowDown') links[Math.min(index + 1, links.length - 1)].focus()
    else if (index > 0) links[index - 1].focus()
    else inputRef.current?.focus()
  }

  return (
    <div className="ws-search-body" onKeyDown={moveFocus}>
      <label className="ws-search-input">
        <IconSearch size={19} />
        <span className="sr-only">Search chapters by title or topic</span>
        <input ref={inputRef} data-initial-focus type="search" placeholder="Search by title or topic" value={query}
          onChange={(event) => setQuery(event.target.value)} />
      </label>
      <p className="ws-search-count" role="status">
        {results.length ? `${results.length} ${results.length === 1 ? 'chapter' : 'chapters'}` : 'No chapters match your search.'}
      </p>
      <ul ref={listRef} className="ws-search-results">
        {results.map(({ subject, section, chapter }) => (
          <li key={chapter.id}>
            <Link to="/lessons/$slug"
              params={{ slug: chapter.slug }}
              onClick={onClose}>
              <span><strong>{chapter.title}</strong><small>{section.title}</small></span>
              <IconArrowRight />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

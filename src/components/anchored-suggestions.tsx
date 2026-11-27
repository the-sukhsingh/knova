import { useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { PencilLine, X, ArrowRight } from 'lucide-react'
import { submitLessonProposal } from '#/lib/learning.functions'
import { GoogleSignInButton } from './google-sign-in-button'
import './anchored-suggestions.css'

type Target = { element: HTMLElement; index: number; original: string; illustration: boolean }

export function AnchoredSuggestions({ children, lessonSlug, revisionId }: { children: ReactNode; lessonSlug: string; revisionId: string }) {
  const root = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [blocks, setBlocks] = useState<HTMLElement[]>([])
  const [selection, setSelection] = useState<Target | null>(null)
  const [active, setActive] = useState<Target | null>(null)
  const [replacement, setReplacement] = useState('')
  const [status, setStatus] = useState('')
  const [sending, setSending] = useState(false)
  const [top, setTop] = useState(0)

  useEffect(() => {
    const elements = Array.from(root.current?.querySelectorAll<HTMLElement>('.ws-document > p, .ws-document figure, .ws-document > .ws-experiment, .reader-prose > p, .reader-prose > aside') ?? [])
    elements.forEach((element) => element.classList.add('suggestible-block'))
    setBlocks(elements)
    return () => elements.forEach((element) => element.classList.remove('suggestible-block'))
  }, [children])

  useEffect(() => {
    function selected() {
      const picked = window.getSelection()
      if (!picked || picked.isCollapsed || !picked.rangeCount) { setSelection(null); return }
      const range = picked.getRangeAt(0)
      const index = blocks.findIndex((element) => element.contains(range.startContainer) && element.contains(range.endContainer))
      if (index < 0 || form.current?.contains(range.startContainer)) { setSelection(null); return }
      setSelection({ element: blocks[index], index, original: picked.toString(), illustration: false })
    }
    document.addEventListener('selectionchange', selected)
    return () => document.removeEventListener('selectionchange', selected)
  }, [blocks])

  useEffect(() => {
    if (!active) return
    function position() {
      if (root.current) setTop(active!.element.getBoundingClientRect().bottom - root.current.getBoundingClientRect().top + 8)
    }
    position()
    const observer = new ResizeObserver(position)
    if (root.current) observer.observe(root.current)
    window.addEventListener('resize', position)
    active.element.classList.add('suggestion-active')
    form.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus({ preventScroll: true })
    return () => { observer.disconnect(); window.removeEventListener('resize', position); active.element.classList.remove('suggestion-active') }
  }, [active])

  function open(target: Target, trigger: HTMLElement) {
    if (sending) return
    returnFocus.current = trigger
    setActive(target)
    setStatus('')
    const key = `commonroom-inline:${lessonSlug}:${revisionId}:${target.index}:${target.original.slice(0, 80)}`
    const initial = target.illustration || target.original.length > 500 ? '' : target.original
    try { setReplacement(sessionStorage.getItem(key) ?? initial) }
    catch { setReplacement(initial) }
  }
  function close() { if (!sending) { setActive(null); returnFocus.current?.focus({ preventScroll: true }) } }
  function draftKey() { return `commonroom-inline:${lessonSlug}:${revisionId}:${active?.index}:${active?.original.slice(0, 80)}` }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!active || sending) return
    if (replacement.trim().length < 12 || replacement.trim() === active.original.trim()) { setStatus('Write a changed version with at least 12 characters.'); return }
    setSending(true)
    setStatus('')
    // Preserve the location and source revision in the existing editor review note.
    const note = `Block ${active.index + 1} · revision ${revisionId}\nOriginal: ${active.original.slice(0, 150)}\nReplacement: ${replacement.trim()}`
    try {
      const result = await submitLessonProposal({ data: { lessonSlug, kind: active.illustration ? 'Suggest an illustration' : 'Rewrite a section', note } })
      if (result.status === 'submitted') setStatus('Submitted for review. Your suggestion is with the editors.')
      else if (result.status === 'not-configured') {
        localStorage.setItem(`commonroom-proposal:${crypto.randomUUID()}`, JSON.stringify({ lessonSlug, revisionId, block: active.index, original: active.original, replacement, note, savedAt: new Date().toISOString() }))
        setStatus('Saved in this browser. Editor submission is not configured yet.')
      } else if (result.status === 'sign-in-required') setStatus('sign-in')
      else setStatus('Could not submit. Your draft is safe; please try again.')
      if (result.status === 'submitted' || result.status === 'not-configured') { try { sessionStorage.removeItem(draftKey()) } catch {} }
    } catch { setStatus('Could not submit. Your draft is safe; please try again.') }
    finally { setSending(false) }
  }

  return <div className="anchored-reading" ref={root}>
    <p className="inline-edit-help">Have a clearer explanation? Select text or use the pencil beside a paragraph or illustration.</p>
    {children}
    {blocks.map((element, index) => createPortal(
      <button type="button" className="content-edit-anchor" aria-label={`Suggest a change to ${element.matches('figure, .ws-experiment') ? 'illustration' : 'paragraph'} ${index + 1}`} aria-expanded={active?.index === index} onClick={(event) => {
        const copy = element.cloneNode(true) as HTMLElement
        copy.querySelectorAll('.content-edit-anchor').forEach((button) => button.remove())
        open(selection?.index === index ? selection : { element, index, original: copy.textContent?.trim() || element.querySelector('img')?.alt || 'Illustration', illustration: element.matches('figure, .ws-experiment') }, event.currentTarget)
      }}><PencilLine size={14} aria-hidden="true" /></button>, element, String(index),
    ))}
    {selection && !active && <button className="selection-edit-anchor" type="button" style={{ top: selection.element.getBoundingClientRect().top - (root.current?.getBoundingClientRect().top ?? 0) }} onMouseDown={(event) => event.preventDefault()} onClick={(event) => open(selection, event.currentTarget)}>Suggest edit <PencilLine size={13} /></button>}
    {active && <form ref={form} className="anchored-edit-form" style={{ top }} onSubmit={submit} aria-label="Suggest a content change" onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); close() } }}>
      <div className="inline-edit-title"><strong>{active.illustration ? 'Improve this illustration' : 'Suggest a replacement'}</strong><button type="button" onClick={close} disabled={sending} aria-label="Close suggestion"><X size={16} /></button></div>
      <blockquote>{active.original.slice(0, 200)}{active.original.length > 200 ? '…' : ''}</blockquote>
      <label htmlFor="inline-replacement">{active.illustration ? 'Describe the new illustration or paste an image URL' : 'Your version'}</label>
      <textarea id="inline-replacement" value={replacement} maxLength={500} minLength={12} required rows={5} readOnly={sending} onChange={(event) => { setReplacement(event.target.value); setStatus(''); try { sessionStorage.setItem(draftKey(), event.target.value) } catch {} }} />
      <div className="inline-edit-footer"><small>{replacement.length}/500 · Reviewed before publishing</small><button type="submit" disabled={sending || status.startsWith('Submitted') || status.startsWith('Saved')}>{sending ? 'Sending…' : 'Submit'}<ArrowRight size={14} /></button></div>
      <div role="status" className="inline-edit-status">{status === 'sign-in' ? <><p>Sign in to submit. Your draft will be kept.</p><GoogleSignInButton /></> : status}</div>
    </form>}
  </div>
}

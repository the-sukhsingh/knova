import * as React from 'react'

interface WorkspaceDialogProps {
  open: boolean
  onClose: () => void
  title: string
  drawer?: boolean
  children: React.ReactNode
}

export function WorkspaceDialog({ open, onClose, title, drawer, children }: WorkspaceDialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const titleId = React.useId()

  React.useEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus()

    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      className="ws-dialog"
      data-drawer={drawer || undefined}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="ws-dialog-inner">
        <div className="ws-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="ws-button" onClick={onClose} data-initial-focus={drawer || undefined}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

import * as React from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { Sidebar } from './components/navigation/sidebar'
import { FloatingControls } from './components/navigation/topbar'
import { MobileNav } from './components/navigation/mobile-nav'
import { CommandPalette } from './components/overlays/command-palette'
import { ZenModeProvider, useZenMode } from './lib/zen-mode'
import { ProgressProvider } from './lib/progress'
import { WorkspacePreferencesProvider } from './lib/workspace-preferences'
import { ThemeProvider } from './lib/theme'
import { IconZenExit } from './components/ui/icons'
import { SubjectOverviewPage } from './subject-overview'

export function ReferenceWorkspace({ subjectSlug, children }: { subjectSlug: string; children?: React.ReactNode }) {
  return (
    <ProgressProvider>
      <WorkspacePreferencesProvider>
        <ThemeProvider>
          <ZenModeProvider>
            <WorkspaceLayout subjectSlug={subjectSlug}>{children}</WorkspaceLayout>
          </ZenModeProvider>
        </ThemeProvider>
      </WorkspacePreferencesProvider>
    </ProgressProvider>
  )
}

function WorkspaceLayout({ subjectSlug, children }: { subjectSlug: string; children?: React.ReactNode }) {
  const [collapsed, setCollapsed] = React.useState(false)
  const [overlay, setOverlay] = React.useState<'curriculum' | 'search' | null>(null)
  const { zenMode, setZenMode } = useZenMode()
  const pathname = useLocation({ select: (location) => location.pathname })
  const closeOverlay = React.useCallback(() => setOverlay(null), [])

  React.useEffect(closeOverlay, [pathname, closeOverlay])
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOverlay((current) => current === 'search' ? null : 'search')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="workspace" data-focus={zenMode || undefined}>
      <a className="ws-skip" href="#workspace-main">Skip to content</a>
      {!zenMode && (
        <header className="ws-topbar">
          <div className="ws-topbar-start">
            <Link to="/" className="ws-brand" aria-label="Commonroom home">
              <span className="ws-brand-mark" aria-hidden="true">c.</span>
              <span>commonroom</span>
            </Link>
          </div>
          <FloatingControls onOpenCommand={() => setOverlay('search')} onToggleMobileMenu={() => setOverlay('curriculum')} />
        </header>
      )}
      <div className="ws-layout" data-collapsed={collapsed || undefined}>
        {!zenMode && <aside className="ws-rail" aria-label="Workspace sidebar"><Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)} /></aside>}
        <main id="workspace-main" className="ws-main" tabIndex={-1}>
          {zenMode && <div className="ws-focus-bar"><button type="button" className="ws-button" onClick={() => setZenMode(false)}><IconZenExit /> Exit focus mode <kbd>Esc</kbd></button></div>}
          {children ?? <SubjectOverviewPage subjectSlug={subjectSlug} />}
        </main>
      </div>
      <MobileNav open={!zenMode && overlay === 'curriculum'} onClose={closeOverlay} />
      <CommandPalette open={overlay === 'search'} onClose={closeOverlay} />
    </div>
  )
}

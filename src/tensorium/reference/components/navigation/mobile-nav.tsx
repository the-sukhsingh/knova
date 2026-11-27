import { WorkspaceDialog } from '../overlays/workspace-dialog'
import { Sidebar } from './sidebar'

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <WorkspaceDialog open={open} onClose={onClose} title="Curriculum" drawer>
      <Sidebar onNavigate={onClose} />
    </WorkspaceDialog>
  )
}

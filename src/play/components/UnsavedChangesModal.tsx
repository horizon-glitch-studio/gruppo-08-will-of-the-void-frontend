import type { Blocker } from 'react-router'
import { Button } from '@/shared/components/Button'
import { Modal } from '@/shared/components/Modal'

/** Asks before leaving a page with unsaved changes. Opened by the blocker of useUnsavedChanges. */
export function UnsavedChangesModal({ blocker }: { blocker: Blocker }) {
  return (
    <Modal open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} title="Leave without saving?">
      <div className="column gap-s">
        <p>Your changes will be lost.</p>
        <div className="row gap-s">
          <Button onClick={() => blocker.reset?.()}>Keep editing</Button>
          <Button tone="danger" variant="primary" onClick={() => blocker.proceed?.()}>
            Leave
          </Button>
        </div>
      </div>
    </Modal>
  )
}

import { useState } from 'react'
import { avatarsService } from '@/shared/api/avatars'
import { usersService } from '@/shared/api/users'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonList } from '@/shared/components/Loading'
import { Modal } from '@/shared/components/Modal'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { Avatar } from './Avatar'
import styles from './AvatarPicker.module.css'

const loadAvatars = () => avatarsService.list()

/** Readable name of an avatar key: avatar_07 becomes "Avatar 7". */
function avatarName(key: string) {
  const number = Number(key.replace(/\D/g, ''))
  return number ? `Avatar ${number}` : key
}

/**
 * Choice of the avatar, in a modal opened from your profile: the preset avatars as radio buttons, the last one without an avatar (the initial), then Save.
 * The content is mounted at each opening, so the choice starts again from your avatar. Closing returns the focus to the button that opened it.
 */
export function AvatarPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [saving, setSaving] = useState(false)

  return (
    <Modal open={open} onClose={() => !saving && onClose()} title="Choose your avatar">
      {open && <AvatarForm onClose={onClose} onSaving={setSaving} />}
    </Modal>
  )
}

/** The avatars and the buttons. After saving, the current player is reloaded, so every avatar on screen follows. */
function AvatarForm({ onClose, onSaving }: { onClose: () => void; onSaving: (saving: boolean) => void }) {
  const { user, reload } = useCurrentUser()
  const { status, data, errorMessage, reload: retry } = useApiQuery(loadAvatars)
  const [chosen, setChosen] = useState(user.avatar)
  const save = useApiAction(async (avatar: string | null) => {
    onSaving(true)
    try {
      await usersService.updateMe({ avatar })
      await reload()
    } finally {
      onSaving(false)
    }
    onClose()
  })

  return (
    <form
      className="column gap-m"
      onSubmit={(event) => {
        event.preventDefault()
        void save.run(chosen)
      }}
    >
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={retry} />}
      <Skeleton loading={status === 'loading'} label="Loading avatars…" fallback={<AvatarGridSkeleton />}>
        {data && (
          <fieldset className={styles.fieldset}>
            <legend className="visually-hidden">Avatars</legend>
            <div className={styles.grid}>
              {[...data.map((option) => option.key), null].map((key) => (
                <label key={key ?? 'none'} className={styles.option}>
                  <input type="radio" name="avatar" value={key ?? ''} className="visually-hidden" checked={chosen === key} onChange={() => setChosen(key)} />
                  <Avatar avatar={key} username={user.username} size="100cqi" sizes="9rem" />
                  <span className="visually-hidden">{key ? avatarName(key) : 'No avatar'}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </Skeleton>
      {save.errorMessage && <ErrorBox message={save.errorMessage} />}
      <div className="row gap-s">
        <Button type="submit" variant="primary" disabled={!data || chosen === user.avatar || save.pending} pending={save.pending}>
          {save.pending ? 'Saving…' : 'Save'}
        </Button>
        <Button disabled={save.pending} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

/** Placeholder of the avatar grid: as many circles as the preset avatars today, and the one without an avatar. */
function AvatarGridSkeleton() {
  return (
    <SkeletonList count={15} className={styles.grid}>
      <SkeletonBlock shape="avatar" />
    </SkeletonList>
  )
}

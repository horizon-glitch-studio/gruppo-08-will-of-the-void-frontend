import { useState } from 'react'
import { SkeletonBlock } from '@/shared/components/Loading'
import { Modal } from '@/shared/components/Modal'
import { RoundButton } from '@/shared/components/RoundButton'
import styles from './ShipDeckHelpHeading.module.css'

/** Title of the collection in the deck editor, with a (?) button that opens how to add and remove cards. id: the id of the title, for the section it names. */
export function ShipDeckHelpHeading({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.head}>
      <h2 id={id} className={styles.title}>
        Add from collection
      </h2>
      <RoundButton className={styles.help} label="How to add and remove cards" onClick={() => setOpen(true)}>
        ?
      </RoundButton>
      <Modal open={open} onClose={() => setOpen(false)} title="Add and remove cards">
        <div className="column gap-s">
          <p>Select a card in your collection to add one copy.</p>
          <p>To remove a copy, select − next to the card in the In the deck list.</p>
          <p>On a small screen, the list is in View deck. Each card of the collection also has − and +.</p>
          <p>A faded card can&apos;t be added now. The deck is full, or it has reached the limit for that rarity or faction.</p>
        </div>
      </Modal>
    </div>
  )
}

/** Placeholder of {@link ShipDeckHelpHeading}: the real title, a circle in place of the (?) button. */
export function ShipDeckHelpHeadingSkeleton() {
  return (
    <div className={styles.head}>
      <h2 className={styles.title}>Add from collection</h2>
      <SkeletonBlock shape="avatar" width="2.25rem" />
    </div>
  )
}

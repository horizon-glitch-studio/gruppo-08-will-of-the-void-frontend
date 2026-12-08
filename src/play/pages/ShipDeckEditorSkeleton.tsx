import { SkeletonBlock, SkeletonField, SkeletonPanel, SkeletonList } from '@/shared/components/Loading'
import { BottomBar } from '../components/BottomBar'
import { ShipCardFiltersSkeleton } from '../components/ShipCardFilters'
import { ShipDeckHelpHeadingSkeleton } from '../components/ShipDeckHelpHeading'
import styles from './ShipDeckEditorPage.module.css'

/**
 * Placeholder of the deck editor, with its real labels, headings and buttons. showImages: the collection as cards or as rows, as the player chose.
 * cover: a saved deck, whose cover stands beside the name (a new deck has none).
 */
export function ShipDeckEditorSkeleton({ showImages, cover }: { showImages: boolean; cover: boolean }) {
  return (
    <div className={`column gap-m ${styles.editor}`}>
      <div className={styles.name}>
        {cover && <span className={styles.cover} data-skeleton />}
        <div className="column gap-s">
          <SkeletonField label="Deck name" />
          <SkeletonField label="Cover" />
        </div>
      </div>
      <div className={styles.layout}>
        <div className="column gap-s">
          <ShipDeckHelpHeadingSkeleton />
          <ShipCardFiltersSkeleton />
          <div className={styles.view}>
            <SkeletonBlock shape="button" label="Cards" />
            <SkeletonBlock shape="button" label="List" />
          </div>
          <SkeletonList count={5} className={showImages ? styles.grid : 'list-plain column gap-xs'} itemClassName={showImages ? styles.pick : undefined}>
            {showImages ? (
              <>
                <SkeletonBlock shape="card" />
                <div className={styles.pickControls}>
                  <SkeletonBlock shape="control" width="6rem" />
                </div>
              </>
            ) : (
              <DeckCardRow />
            )}
          </SkeletonList>
        </div>
        <div className={styles.side}>
          <SkeletonBlock shape="button" label="Save deck" />
          <SkeletonPanel className={styles.panel}>
            <div className="column gap-m">
              <SkeletonBlock width="10rem" />
              <SkeletonBlock width="70%" />
              <SkeletonBlock width="60%" />
              {Array.from({ length: 3 }, (_, index) => (
                <DeckCardRow key={index} />
              ))}
            </div>
          </SkeletonPanel>
        </div>
      </div>
      <BottomBar tone="ship" className={styles.bar}>
        <SkeletonBlock className={styles.barStatus} width="4rem" />
        <SkeletonBlock shape="button" label="View deck" />
        <SkeletonBlock shape="button" label="Save" />
      </BottomBar>
    </div>
  )
}

function DeckCardRow() {
  return (
    <div className="row gap-xs">
      <SkeletonBlock shape="image" width="3rem" />
      <div className="column gap-xs">
        <SkeletonBlock width="9rem" />
        <SkeletonBlock width="6rem" />
      </div>
      <SkeletonBlock shape="control" width="4rem" />
    </div>
  )
}

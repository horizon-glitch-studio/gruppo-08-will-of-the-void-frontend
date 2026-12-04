import { SkeletonBlock, SkeletonPanel } from '@/shared/components/Loading'
import { BottomBar } from '../components/BottomBar'
import styles from './ShipDeckEditorPage.module.css'

export function ShipDeckEditorSkeleton({ showImages }: { showImages: boolean }) {
  return (
    <div className="column gap-m">
      <div className={styles.top}>
        <SkeletonBlock className={styles.name} shape="control" />
        <div className={styles.topSave}>
          <SkeletonBlock shape="button" width="8rem" />
        </div>
      </div>
      <div className={styles.layout}>
        <div className="column gap-s">
          <SkeletonBlock shape="heading" width="12rem" />
          <div className="row gap-s">
            <SkeletonBlock shape="control" width="min(100%, 12rem)" />
            <SkeletonBlock shape="control" width="8rem" />
            <SkeletonBlock shape="control" width="8rem" />
          </div>
          <ul className={showImages ? styles.grid : 'list-plain column gap-xs'}>
            {Array.from({ length: 5 }, (_, index) => (
              <li key={index} className={showImages ? styles.pick : undefined}>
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
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.side}>
          <SkeletonPanel className={styles.panel}>
            <div className="column gap-m">
              <SkeletonBlock shape="heading" width="10rem" />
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
        <SkeletonBlock shape="button" width="6rem" />
        <SkeletonBlock shape="button" width="5rem" />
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

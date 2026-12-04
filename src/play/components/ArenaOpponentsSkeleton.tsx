import { SkeletonBlock, SkeletonEntry, SkeletonList } from '@/shared/components/Loading'

/**
 * Placeholder of an opponent list in Quick, Ranked and Friend: one panel per opponent with the real action label.
 * refresh: the list has the Refresh opponents button under it.
 */
export function ArenaOpponentsSkeleton({ action, refresh = false }: { action: string; refresh?: boolean }) {
  return (
    <>
      <SkeletonList count={3} className="list-plain column gap-s">
        <SkeletonEntry actions={[action]} />
      </SkeletonList>
      {refresh && <SkeletonBlock shape="button" label="Refresh opponents" />}
    </>
  )
}

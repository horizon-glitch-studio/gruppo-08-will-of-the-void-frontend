import { SkeletonBlock, SkeletonEntry, SkeletonList } from '@/shared/components/Loading'
import { SummonerNameSkeleton } from './SummonerName'

/**
 * Placeholder of an opponent list in Quick, Ranked and Friend: one panel per opponent with the avatar, the name and the real action label.
 * refresh: the list has the Refresh opponents button under it.
 */
export function ArenaOpponentsSkeleton({ action, refresh = false }: { action: string; refresh?: boolean }) {
  return (
    <>
      <SkeletonList count={3} className="list-plain column gap-s">
        <SkeletonEntry summoner={<SummonerNameSkeleton heading="h3" />} actions={[action]} />
      </SkeletonList>
      {refresh && <SkeletonBlock shape="button" label="Refresh opponents" />}
    </>
  )
}

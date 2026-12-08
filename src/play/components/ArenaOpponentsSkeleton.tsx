import { SkeletonEntry, SkeletonList } from '@/shared/components/Loading'
import { SummonerNameSkeleton } from './SummonerName'

/** Placeholder of an opponent list in Quick, Ranked and Friend: one row per opponent with the avatar, the name and the real action label. */
export function ArenaOpponentsSkeleton({ action }: { action: string }) {
  return (
    <SkeletonList count={3} className="list-rows">
      <SkeletonEntry summoner={<SummonerNameSkeleton heading="h3" />} actions={[action]} panel={false} />
    </SkeletonList>
  )
}

import { SkeletonBlock, SkeletonPanel } from '@/shared/components/Loading'

export function ArenaOpponentsSkeleton({ ranked = false }: { ranked?: boolean }) {
  return (
    <div className="column gap-m">
      <SkeletonBlock shape="heading" width="12rem" />
      <SkeletonBlock width="min(100%, 28rem)" />
      <div className="column gap-xs">
        <SkeletonBlock width="6rem" />
        <SkeletonBlock shape="control" />
      </div>
      <ul className="list-plain column gap-s">
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index}>
            <SkeletonPanel>
              <div className="column gap-s">
                <SkeletonBlock shape="heading" width="10rem" />
                <SkeletonBlock width={ranked ? 'min(100%, 18rem)' : '7rem'} />
                {ranked && <SkeletonBlock width="4rem" />}
                <SkeletonBlock shape="button" />
              </div>
            </SkeletonPanel>
          </li>
        ))}
      </ul>
      <SkeletonBlock shape="button" width="12rem" />
    </div>
  )
}

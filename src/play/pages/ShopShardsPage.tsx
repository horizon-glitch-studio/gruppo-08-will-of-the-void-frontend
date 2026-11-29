import { ButtonLink } from '@/shared/components/Button'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { paths } from '../routes/paths'

/**
 * Ways to earn Shards, from the economy rules of the backend (ShardService).
 * The amounts are not shown: the backend keeps them in its configuration, not yet final, and no endpoint returns them.
 */
const sources = [
  { title: 'Daily bonus', text: 'The first time you log in each day, in your time zone.' },
  { title: 'Comeback bonus', text: 'When you come back after some days away.' },
  { title: 'Email verification', text: 'Once, when you verify your email address.' },
  { title: 'Invites', text: 'When a Summoner who joined with your invite code verifies their email and battles different opponents.' },
  { title: 'Orbits', text: 'The first time you reach an Orbit in a season.' },
  { title: 'End of season', text: 'A reward for the Orbit you hold when the season resets, if you played during it.' },
]

/**
 * Shards: balance and how to earn them.
 * The product plan allows buying Shards from month 13: the purchase goes on this screen.
 */
export function ShopShardsPage() {
  const { user } = useCurrentUser()

  return (
    <div className="column gap-m">
      <p>
        Your balance: <strong>{user.shardBalance.toLocaleString('en-US')} Shards</strong>
      </p>

      <section aria-labelledby="shards-earn" className="column gap-s">
        <h2 id="shards-earn" className="h3">
          Earn Shards by playing
        </h2>
        <p>You can't buy Shards yet. You get them here:</p>
        <dl className="column gap-xs">
          {sources.map((source) => (
            <div key={source.title}>
              <dt>
                <strong>{source.title}</strong>
              </dt>
              <dd>{source.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ButtonLink to={paths.shopHistory} tone="shop">
        See your Shard history
      </ButtonLink>
    </div>
  )
}

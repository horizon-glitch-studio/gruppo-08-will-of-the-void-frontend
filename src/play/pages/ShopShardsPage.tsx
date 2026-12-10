import { CurrencyEthIcon } from '@phosphor-icons/react'
import { cardsService, type Economy } from '@/shared/api/cards'
import { ButtonLink } from '@/shared/components/Button'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { orbitName, type Orbit } from '@/shared/orbits'
import { paths } from '../routes/paths'
import styles from './ShopShardsPage.module.css'

/** One way to earn Shards. amount and condition read the economy rules when they are loaded (undefined until then). */
interface Source {
  title: string
  amount?: (economy: Economy) => number
  condition: (economy?: Economy) => string
  /** End of season: the reward of each Orbit, listed under the condition. */
  orbits?: boolean
}

/** Ways to earn Shards, from the economy rules of the backend (ShardService, GET /game-data). */
const sources: Source[] = [
  { title: 'Daily bonus', amount: (economy) => economy.daily, condition: () => 'The first time you are on the platform each day, in your time zone.' },
  {
    title: 'Comeback bonus',
    amount: (economy) => economy.comeback,
    condition: (economy) =>
      economy ? `When you come back after ${economy.comebackAbsenceDays} days away, at most once every ${economy.comebackIntervalDays} days.` : 'When you come back after some days away.',
  },
  { title: 'Email verification', amount: (economy) => economy.email, condition: () => 'Once, when you verify your email address.' },
  {
    title: 'Invites',
    amount: (economy) => economy.invite,
    condition: (economy) =>
      `When a Summoner who joined with your invite code verifies their email and battles ${economy ? `${economy.inviteRequiredOpponents} different opponents` : 'different opponents'}.`,
  },
  { title: 'Orbits', amount: (economy) => economy.orbit, condition: () => 'For each Orbit, the first time you reach it in a season.' },
  { title: 'End of season', condition: () => 'A reward for the Orbit you hold when the season resets, if you played at least one Ranked match.', orbits: true },
]

/** End of season reward of each Orbit, from the lowest. */
const seasonRewards: [Orbit, (economy: Economy) => number][] = [
  ['ORBIT_1', (economy) => economy.seasonOrbit1],
  ['ORBIT_2', (economy) => economy.seasonOrbit2],
  ['ORBIT_3', (economy) => economy.seasonOrbit3],
  ['ORBIT_4', (economy) => economy.seasonOrbit4],
]

/** An amount of Shards with the icon of the top bar. */
function Shards({ value }: { value: number }) {
  return (
    <span className={styles.amount}>
      {value.toLocaleString('en-US')}
      <CurrencyEthIcon size={20} weight="bold" aria-hidden="true" />
      <span className="visually-hidden"> Shards</span>
    </span>
  )
}

/**
 * Shards: balance and how to earn them, each way with its amount.
 * The amounts come from the game rules; if they cannot be loaded, the ways to earn stay, without amounts.
 * The product plan allows buying Shards from month 13: the purchase goes on this screen.
 */
export function ShopShardsPage() {
  const { user } = useCurrentUser()
  const gameData = useApiQuery(cardsService.getGameData)
  const economy = gameData.status === 'success' ? gameData.data.economy : undefined

  return (
    <div className="column gap-m">
      {/* Balance and ways to earn on frosted glass over the Shards image */}
      <div className={`glass column gap-m ${styles.info}`}>
        <p>
          Your balance: <strong>{user.shardBalance.toLocaleString('en-US')} Shards</strong>
        </p>

        <section aria-labelledby="shards-earn" className="column gap-s">
          <h2 id="shards-earn" className="h3">
            Earn Shards by playing
          </h2>
          <p>Nothing here is bought with real money. Shards are earned by playing.</p>
          <ul className={styles.sources}>
            {sources.map((source) => (
              <li key={source.title} className={styles.source}>
                <p className={styles.head}>
                  <span className={styles.title}>{source.title}</span>
                  {economy && source.amount && <Shards value={source.amount(economy)} />}
                </p>
                <p className={styles.condition}>{source.condition(economy)}</p>
                {source.orbits && economy && (
                  <ul className={styles.orbits}>
                    {seasonRewards.map(([orbit, reward]) => (
                      <li key={orbit} className={styles.head}>
                        <span>{orbitName(orbit)}</span>
                        <Shards value={reward(economy)} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ButtonLink to={paths.shopHistory} tone="shop">
        See your Shard history
      </ButtonLink>
    </div>
  )
}

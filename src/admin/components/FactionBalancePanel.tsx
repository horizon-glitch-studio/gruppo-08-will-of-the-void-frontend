import { Link } from 'react-router'
import { Panel } from '@/shared/components/Panel'
import type { FactionBalance } from '../api/cards'
import styles from './FactionBalancePanel.module.css'

/** Shows the balance thresholds and any outliers for a faction. */
export function FactionBalancePanel({ balance, heading }: { balance: FactionBalance; heading: string }) {
  return (
    <Panel as="section" tone="ship">
      <div className="column gap-xs">
        <h2 className="h3">{heading}</h2>
        <p>
          {balance.activeCards} active cards in {balance.faction.name}
        </p>
        {balance.checked ? (
          <>
            <p>
              Average ATK share: {balance.averageAtkShare}% · Target: 45% ·{' '}
              <strong className={styles.result} data-passing={balance.averageOk}>
                {balance.averageOk ? 'Within tolerance' : 'Outside tolerance'}
              </strong>
            </p>
            <ul className={`list-plain ${styles.bands}`}>
              {balance.bands.map(({ from, to, actual, required, ok }) => (
                <li key={from}>
                  <strong>
                    {from}–{to}% ATK share
                  </strong>
                  <span>
                    {actual}% of cards · {required}% required
                  </span>
                  <span className={styles.result} data-passing={ok}>
                    {ok ? 'Meets target' : 'Below target'}
                  </span>
                </li>
              ))}
            </ul>
            {balance.outsideCards.length > 0 && (
              <details>
                <summary>Cards outside the widest band</summary>
                <ul>
                  {balance.outsideCards.map(({ id, name, atkShare }) => (
                    <li key={id}>
                      <Link to={`/cards/${id}`}>{name}</Link> · {atkShare}%
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        ) : (
          <p>There are too few active cards for a balance check.</p>
        )}
      </div>
    </Panel>
  )
}

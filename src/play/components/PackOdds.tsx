import type { Pack } from '../api/shop'
import { guaranteeLabel } from '../labels'
import styles from './PackOdds.module.css'

/** Probability as a percentage. The API sends a percentage: 70 = 70%. */
function formatOdds(probability: number) {
  return `${Number(probability.toFixed(1))}%`
}

type PackOddsData = Pick<Pack, 'name' | 'slots'> & Partial<Pick<Pack, 'guarantees'>>

/** Drop rates per slot and any guarantees of one pack. */
export function PackOdds({ pack }: { pack: PackOddsData }) {
  const guarantees = pack.guarantees ?? []
  return (
    <div className="column gap-m">
      <table className={`data-table ${styles.odds}`}>
        <caption className="visually-hidden">Drop rates of {pack.name}</caption>
        <thead>
          <tr>
            <th scope="col">Slot</th>
            <th scope="col">Rarity</th>
            <th scope="col">Chance</th>
          </tr>
        </thead>
        <tbody>
          {pack.slots.flatMap((slot) =>
            slot.odds.map((odds, index) => (
              <tr key={`${slot.position}-${odds.rarityId}`} data-first={index === 0 || undefined}>
                {index === 0 && (
                  <th scope="row" rowSpan={slot.odds.length}>
                    {slot.position}
                  </th>
                )}
                <td>{odds.rarityName}</td>
                <td>{formatOdds(odds.probability)}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
      {guarantees.length > 0 && (
        <div className="column gap-2xs">
          <h3 className={styles.oddsTitle}>Guarantees</h3>
          <ul className={styles.guarantees}>
            {guarantees.map((guarantee) => (
              <li key={guarantee.type}>
                {guaranteeLabel(guarantee.type)} at least every {guarantee.everyPacks} packs
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

import { backgrounds, type BackgroundName } from '../content/backgrounds'
import styles from './ScreenBackground.module.css'

/**
 * Background image of a screen: sets the scene only, fixed behind the whole screen, under the text on panels and .glass.
 * A square image covers the screen, so it follows the larger side of the window. Half of it: at --opacity-background the detail of a larger file does not show, and the file weighs about half.
 */
export function ScreenBackground({ name }: { name: BackgroundName }) {
  const background = backgrounds[name]
  return <img className={styles.background} src={background.src} srcSet={background.srcSet} sizes="max(50vw, 50vh)" alt="" decoding="async" />
}

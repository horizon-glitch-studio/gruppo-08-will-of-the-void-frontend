import { ArrowCounterClockwiseIcon, CaretDownIcon, PlanetIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ButtonLink } from '@/shared/components/Button'
import { Panel } from '@/shared/components/Panel'
import { orbitName } from '@/shared/orbits'
import { ORBIT_RANGES, TUTORIAL_STEPS, type TutorialStep } from '../content/tutorial'
import { paths } from '../routes/paths'
import styles from './TutorialPage.module.css'

/** The Orbits with their Trophies and season reward, in the Trophies step. */
function OrbitTable() {
  return (
    <div className={styles.tableWrap}>
      <table className={`data-table ${styles.table}`}>
        <caption className="visually-hidden">Orbits, their Trophies and their season reward</caption>
        <thead>
          <tr>
            <th scope="col">Orbit</th>
            <th scope="col">Trophies</th>
            <th scope="col">Season reward</th>
          </tr>
        </thead>
        <tbody>
          {ORBIT_RANGES.map(({ orbit, trophies, reward }) => (
            <tr key={orbit}>
              <th scope="row">{orbitName(orbit)}</th>
              <td>{trophies}</td>
              <td>{reward} Shards</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Scrolls a step under the contents. From the contents: always, and the focus moves to its title.
 * From its own title: only if closing the step above moved it out of view. Smooth only without reduced motion.
 */
function bringIntoView(id: string, from: 'contents' | 'title') {
  const section = document.getElementById(`tutorial-${id}`)
  if (!section) return
  const behavior = window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 'smooth' : 'auto'
  if (from === 'contents' || section.getBoundingClientRect().top < parseFloat(getComputedStyle(section).scrollMarginBlockStart)) section.scrollIntoView({ block: 'start', behavior })
  if (from === 'contents') document.getElementById(`tutorial-${id}-title`)?.focus({ preventScroll: true })
}

/** One step as an accordion item: the title is the button that opens and closes it. number: its place in the tutorial, from 1. */
function Step({ step, number, open, onToggle }: { step: TutorialStep; number: number; open: boolean; onToggle: () => void }) {
  const { id, title, Icon, tone, intro, points, orbits, links } = step
  return (
    <Panel as="section" id={`tutorial-${id}`} tone={tone} className={styles.step} aria-labelledby={`tutorial-${id}-title`}>
      <h2 className={styles.title}>
        <button type="button" id={`tutorial-${id}-title`} className={styles.toggle} aria-expanded={open} aria-controls={`tutorial-${id}-content`} onClick={onToggle}>
          <Icon size={24} weight="bold" aria-hidden="true" className={styles.icon} />
          <span className={styles.label}>
            {number}. {title}
          </span>
          <CaretDownIcon size={20} weight="bold" aria-hidden="true" className={styles.caret} />
        </button>
      </h2>
      <div id={`tutorial-${id}-content`} className="column gap-s" hidden={!open}>
        <p>{intro}</p>
        <ul className={styles.points}>
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        {orbits && <OrbitTable />}
        <div className="row gap-s">
          {links.map(({ to, label }) => (
            <ButtonLink key={to} to={to} tone={tone}>
              {label}
            </ButtonLink>
          ))}
        </div>
      </div>
    </Panel>
  )
}

/**
 * Tutorial screen: a sticky table of contents, then the seven steps as an accordion, one open at a time (the first at the start).
 * A step chosen in the contents opens, scrolls under the contents and takes the focus. Ends with the hub and the story.
 */
export function TutorialPage() {
  const [openId, setOpenId] = useState<string | undefined>(TUTORIAL_STEPS[0].id)
  // The step to bring into view once it is open: from the contents, or from its own title
  const pending = useRef<{ id: string; from: 'contents' | 'title' }>(undefined)
  const contents = useRef<HTMLDetailsElement>(null)

  // After the render that opened the step, when it has its final place
  useEffect(() => {
    if (pending.current) bringIntoView(pending.current.id, pending.current.from)
    pending.current = undefined
  })

  function toggle(id: string) {
    const opening = openId !== id
    if (opening) pending.current = { id, from: 'title' }
    setOpenId(opening ? id : undefined)
  }

  function choose(event: MouseEvent<HTMLAnchorElement>, id: string) {
    event.preventDefault()
    if (contents.current) contents.current.open = false
    if (openId === id) bringIntoView(id, 'contents')
    else {
      pending.current = { id, from: 'contents' }
      setOpenId(id)
    }
  }

  return (
    <section className={`column gap-m ${styles.page}`}>
      <p className={styles.intro}>
        Your first steps aboard, in the order you need them. Each step links to its pages. The complete rules are in the <a href="/rulebook/">Rulebook</a>.
      </p>

      <nav className={styles.contents} aria-labelledby="tutorial-contents">
        <details ref={contents}>
          <summary id="tutorial-contents">Contents</summary>
          <ol className="list-plain">
            {TUTORIAL_STEPS.map(({ id, title }, index) => (
              <li key={id}>
                <a href={`#tutorial-${id}`} aria-current={openId === id || undefined} onClick={(event) => choose(event, id)}>
                  {index + 1}. {title}
                </a>
              </li>
            ))}
          </ol>
        </details>
      </nav>

      {TUTORIAL_STEPS.map((step, index) => (
        <Step key={step.id} step={step} number={index + 1} open={openId === step.id} onToggle={() => toggle(step.id)} />
      ))}

      <div className="row gap-s">
        <ButtonLink to={paths.hub} variant="primary" icon={<PlanetIcon size={18} weight="bold" />}>
          Back to hub
        </ButtonLink>
        <ButtonLink to={paths.story(1)} icon={<ArrowCounterClockwiseIcon size={18} weight="bold" />}>
          Replay story
        </ButtonLink>
      </div>
    </section>
  )
}

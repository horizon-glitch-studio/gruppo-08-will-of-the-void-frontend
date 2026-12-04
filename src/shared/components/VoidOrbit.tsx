import { useId, type ReactNode } from 'react'

/*
 * Drawing units: the scene is a 200 × 100 SVG box, centered at (100, 50).
 * Orbits are ellipses around the center, all tilted by TILT degrees.
 * The center disk is 80 units wide, so 40% of the scene width.
 */
const CENTER = { x: 100, y: 50 }
const TILT = -14

/** Orbit radii in drawing units, and the time of one turn. */
const orbits = {
  inner: { rx: 66, ry: 20, seconds: 26 },
  middle: { rx: 82, ry: 26, seconds: 40 },
  outer: { rx: 98, ry: 32, seconds: 60 },
} as const

type OrbitName = keyof typeof orbits

/**
 * One planet on an orbit.
 * phase: where it starts, from 0 to 1 (0 = right end of the orbit, 0.25 = front, 0.75 = back). Also its place when motion is reduced.
 */
interface Planet {
  orbit: OrbitName
  color: 'indigo' | 'violet' | 'purple'
  size: 's' | 'm' | 'l'
  phase: number
  ring?: boolean
}

const planets: Planet[] = [
  { orbit: 'inner', color: 'indigo', size: 'l', phase: 0.15 },
  { orbit: 'middle', color: 'violet', size: 'm', phase: 0.65 },
  { orbit: 'middle', color: 'purple', size: 'm', phase: 0.35, ring: true },
  { orbit: 'outer', color: 'indigo', size: 's', phase: 0.05 },
  { orbit: 'outer', color: 'violet', size: 's', phase: 0.55, ring: true },
  { orbit: 'outer', color: 'purple', size: 's', phase: 0.8 },
]

const radius = { s: 4, m: 6, l: 7.5 } as const

/** Ellipse as a path, starting at its right end and running clockwise: first the front half, then the back half. */
function orbitPath({ rx, ry }: { rx: number; ry: number }) {
  const { x, y } = CENTER
  return `M ${x + rx} ${y} A ${rx} ${ry} 0 1 1 ${x - rx} ${y} A ${rx} ${ry} 0 1 1 ${x + rx} ${y}`
}

/** The orbits and planets, in one of the two layers: behind the disk or in front of it. */
function OrbitLayer({ layer, ids, still }: { layer: 'back' | 'front'; ids: string; still?: boolean }) {
  return (
    <svg className="void-orbit-layer" data-layer={layer} viewBox="0 0 200 100" aria-hidden="true">
      {layer === 'back' && (
        <defs>
          {(Object.keys(orbits) as OrbitName[]).map((name) => (
            <path key={name} id={`${ids}-${name}`} d={orbitPath(orbits[name])} />
          ))}
          {/* Half planes in tilted coordinates: above the long axis of the orbits is the back, below is the front */}
          <clipPath id={`${ids}-back`}>
            <rect x="-100" y="-100" width="400" height="150" />
          </clipPath>
          <clipPath id={`${ids}-front`}>
            <rect x="-100" y="50" width="400" height="150" />
          </clipPath>
        </defs>
      )}
      <g transform={`rotate(${TILT} ${CENTER.x} ${CENTER.y})`}>
        <g clipPath={`url(#${ids}-${layer})`}>
          {(Object.keys(orbits) as OrbitName[]).map((name) => (
            <use key={name} href={`#${ids}-${name}`} className="void-orbit-path" />
          ))}
        </g>
        {/* Back layer: every planet, whole (the disk covers the ones behind it). Front layer: only the part on the front half */}
        <g clipPath={layer === 'front' ? `url(#${ids}-front)` : undefined}>
          {(still === undefined ? [false, true] : [still]).map((fixed) => (
            <g key={String(fixed)} data-system-motion={still === undefined ? (fixed ? 'reduced' : 'full') : undefined}>
              {planets.map((planet) => (
                <PlanetShape key={`${planet.orbit}-${planet.phase}`} planet={planet} ids={ids} still={fixed} />
              ))}
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

function PlanetShape({ planet, ids, still }: { planet: Planet; ids: string; still: boolean }) {
  const orbit = orbits[planet.orbit]
  const r = radius[planet.size]
  const seconds = orbit.seconds
  const begin = `${-seconds * planet.phase}s`
  const angle = planet.phase * 2 * Math.PI
  // Without motion: fixed on its orbit at its phase
  const place = still ? `translate(${CENTER.x + orbit.rx * Math.cos(angle)} ${CENTER.y + orbit.ry * Math.sin(angle)})` : undefined

  return (
    <g className="void-orbit-planet" data-color={planet.color} transform={place}>
      {!still && (
        <>
          <animateMotion dur={`${seconds}s`} begin={begin} repeatCount="indefinite">
            <mpath href={`#${ids}-${planet.orbit}`} />
          </animateMotion>
        </>
      )}
      <g>
        {!still && <animateTransform attributeName="transform" type="scale" values="1;1.15;1;0.8;1" keyTimes="0;0.25;0.5;0.75;1" dur={`${seconds}s`} begin={begin} repeatCount="indefinite" />}
        <circle r={r} />
        {planet.ring && <ellipse rx={r * 2.1} ry={r * 0.4} className="void-orbit-ring" />}
      </g>
    </g>
  )
}

/** The full Void scene, with an optional link or label above its front orbits. */
export function VoidOrbit({ still, className, children }: { still?: boolean; className?: string; children?: ReactNode }) {
  const ids = useId()

  return (
    <span className={className ? `void-orbit ${className}` : 'void-orbit'} data-still={still || undefined} aria-hidden={children ? undefined : true}>
      <OrbitLayer layer="back" ids={ids} still={still} />
      <span className="void-orbit-disk" aria-hidden="true" />
      {children}
      <OrbitLayer layer="front" ids={ids} still={still} />
    </span>
  )
}

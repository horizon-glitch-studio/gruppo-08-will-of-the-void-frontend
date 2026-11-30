/** League of a Summoner, from ORBIT_1 to ORBIT_4, as the backend sends it (enum Orbit). */
export type Orbit = 'ORBIT_1' | 'ORBIT_2' | 'ORBIT_3' | 'ORBIT_4'

/** Player-facing names of the Orbits, as in the backend (season/Orbit.java). */
const ORBIT_NAMES: Record<Orbit, string> = { ORBIT_1: 'Brink Orbit', ORBIT_2: 'Drift Orbit', ORBIT_3: 'Halo Orbit', ORBIT_4: 'Zenith Orbit' }

/** Display name of an Orbit, for example "Halo Orbit". */
export function orbitName(orbit: Orbit) {
  return ORBIT_NAMES[orbit]
}

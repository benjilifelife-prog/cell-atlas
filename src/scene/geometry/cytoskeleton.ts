import { type BufferGeometry, CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from 'three'
import { inCutaway, surfacePoint } from './cellShape'
import { mergeParts } from './parametric'
import { mulberry32, randomUnitVector } from './seededRandom'

const MICROTUBULE_COUNT = 24
const MICROTUBULE_RADIUS = 0.028
const ACTIN_COUNT = 80
const ACTIN_RADIUS = 0.02
const ACTIN_HALF_LENGTH = 0.8
// Fraction of the cell size at which filament tips and the actin cortex sit.
const CORTEX_SCALE = 0.955

/** The centrosome's pair of centrioles, at right angles to each other, centred on the origin. */
export function buildCentrioles(): BufferGeometry {
  const mother = new CylinderGeometry(0.11, 0.11, 0.42, 12).translate(-0.12, 0, 0)
  const daughter = new CylinderGeometry(0.11, 0.11, 0.42, 12).rotateZ(Math.PI / 2).translate(0.2, 0, 0.14)
  return mergeParts([mother, daughter])
}

/**
 * Routes of the microtubules, radiating from the centrosome to the cell cortex and bent
 * around the nucleus and rough ER: any sample point closer to the centre than `clearance`
 * is pushed out to it. Routes that enter a region where `blocked` is true are discarded.
 */
export function microtubulePaths(
  centrosome: Vector3,
  clearance: number,
  blocked: (p: Vector3) => boolean,
  seed = 41,
): CatmullRomCurve3[] {
  const rng = mulberry32(seed)
  const outward = centrosome.clone().normalize()
  const paths: CatmullRomCurve3[] = []

  let made = 0
  while (made < MICROTUBULE_COUNT) {
    const direction = randomUnitVector(rng)
    // Skip tips on the far side of the nucleus; those paths would have to wrap right around it.
    if (direction.dot(outward) < -0.55) continue
    const tip = surfacePoint(direction, CORTEX_SCALE)
    const points: Vector3[] = []
    for (let i = 0; i <= 6; i++) {
      const p = centrosome.clone().lerp(tip, i / 6)
      if (p.length() < clearance) p.setLength(clearance)
      points.push(p)
    }
    if (points.some(blocked)) continue
    paths.push(new CatmullRomCurve3(points))
    made++
  }

  return paths
}

export function buildMicrotubules(paths: CatmullRomCurve3[]): BufferGeometry {
  return mergeParts(paths.map((path) => new TubeGeometry(path, 28, MICROTUBULE_RADIUS, 5)))
}

/** Cortical actin: short filaments lying just under the plasma membrane. */
export function buildActinCortex(seed = 43): BufferGeometry {
  const rng = mulberry32(seed)
  const parts: BufferGeometry[] = []

  let made = 0
  while (made < ACTIN_COUNT) {
    const middle = surfacePoint(randomUnitVector(rng), CORTEX_SCALE)
    // No cortex where the membrane has been cut away.
    if (inCutaway(middle)) continue
    const along = randomUnitVector(rng).cross(middle).setLength(ACTIN_HALF_LENGTH)
    const points = [
      surfacePoint(middle.clone().add(along), CORTEX_SCALE),
      middle,
      surfacePoint(middle.clone().sub(along), CORTEX_SCALE),
    ]
    parts.push(new TubeGeometry(new CatmullRomCurve3(points), 8, ACTIN_RADIUS, 4))
    made++
  }

  return mergeParts(parts)
}

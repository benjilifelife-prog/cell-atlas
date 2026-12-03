import { type BufferGeometry, CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { mergeParts } from './parametric'
import { mulberry32, randomUnitVector } from './seededRandom'

const TUBE_COUNT = 22
const TUBE_RADIUS = 0.13
const STEP = 0.9

function endCap(at: Vector3): BufferGeometry {
  return new SphereGeometry(TUBE_RADIUS, 8, 6).translate(at.x, at.y, at.z)
}

/**
 * Smooth ER as a branching tubular network: random walks confined to a sphere, where
 * most new tubules start from a point on an existing one.
 */
export function buildSmoothEr(center: Vector3, regionRadius: number, seed = 23): BufferGeometry {
  const rng = mulberry32(seed)
  const junctions: Vector3[] = []
  const parts: BufferGeometry[] = []

  for (let t = 0; t < TUBE_COUNT; t++) {
    const branches = junctions.length > 0 && rng() < 0.6
    let current = branches
      ? junctions[Math.floor(rng() * junctions.length)].clone()
      : center.clone().addScaledVector(randomUnitVector(rng), regionRadius * 0.8 * Math.cbrt(rng()))
    const direction = randomUnitVector(rng)
    const points = [current.clone()]

    const steps = 4 + Math.floor(rng() * 4)
    for (let s = 0; s < steps; s++) {
      direction.addScaledVector(randomUnitVector(rng), 0.9).normalize()
      let next = current.clone().addScaledVector(direction, STEP)
      if (next.distanceTo(center) > regionRadius) {
        // Leaving the region: turn back toward its centre.
        direction.copy(center).sub(current).normalize()
        next = current.clone().addScaledVector(direction, STEP)
      }
      current = next
      points.push(current.clone())
      junctions.push(current.clone())
    }

    parts.push(
      new TubeGeometry(new CatmullRomCurve3(points), points.length * 8, TUBE_RADIUS, 8),
      endCap(points[0]),
      endCap(points[points.length - 1]),
    )
  }

  return mergeParts(parts)
}

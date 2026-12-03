import { type BufferGeometry, QuadraticBezierCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { mergeParts } from './parametric'
import { mulberry32, randomUnitVector, type Rng } from './seededRandom'

interface Zone {
  center: Vector3
  radius: number
}

const TUBE_RADIUS = 0.075
const JUNCTION_RADIUS = 0.1
const JUNCTIONS_PER_UNIT_VOLUME = 1.3
const MIN_JUNCTION_SPACING = 0.55
const LINKS_PER_JUNCTION = 3

/** Junction points spread through a zone, no two closer than the minimum spacing. */
function scatterJunctions(zone: Zone, rng: Rng, allowed: (p: Vector3) => boolean): Vector3[] {
  const target = Math.round((4 / 3) * Math.PI * zone.radius ** 3 * JUNCTIONS_PER_UNIT_VOLUME)
  const junctions: Vector3[] = []
  for (let attempt = 0; junctions.length < target && attempt < target * 30; attempt++) {
    const p = zone.center.clone().addScaledVector(randomUnitVector(rng), zone.radius * Math.cbrt(rng()))
    if (!allowed(p) || junctions.some((other) => other.distanceTo(p) < MIN_JUNCTION_SPACING)) continue
    junctions.push(p)
  }
  return junctions
}

/**
 * Smooth ER as a polygonal network of tubules: junctions scattered through each zone,
 * each joined to its nearest neighbours by a slightly bowed tubule.
 */
export function buildSmoothEr(zones: Zone[], allowed: (p: Vector3) => boolean, seed = 23): BufferGeometry {
  const rng = mulberry32(seed)
  const parts: BufferGeometry[] = []

  for (const zone of zones) {
    const junctions = scatterJunctions(zone, rng, allowed)
    const linked = new Set<string>()

    junctions.forEach((junction, i) => {
      parts.push(new SphereGeometry(JUNCTION_RADIUS, 8, 6).translate(junction.x, junction.y, junction.z))

      const nearest = junctions
        .map((other, j) => ({ j, distance: other.distanceTo(junction) }))
        .filter(({ j }) => j !== i)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, LINKS_PER_JUNCTION)

      for (const { j, distance } of nearest) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`
        if (linked.has(key)) continue
        linked.add(key)
        const bow = junction
          .clone()
          .lerp(junctions[j], 0.5)
          .addScaledVector(randomUnitVector(rng), distance * 0.18)
        parts.push(new TubeGeometry(new QuadraticBezierCurve3(junction, bow, junctions[j]), 6, TUBE_RADIUS, 6))
      }
    })
  }

  return mergeParts(parts)
}

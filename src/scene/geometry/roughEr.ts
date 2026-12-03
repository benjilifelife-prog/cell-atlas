import { type BufferGeometry, Vector3 } from 'three'
import { CUT_PHI_LENGTH, CUT_PHI_START } from './cellShape'
import { mergeParts, parametricSurface } from './parametric'
import { mulberry32, randomRange, type Rng } from './seededRandom'

interface RoughErSpec {
  layerRadii: number[]
  lumen: number
  thetaMin: number
  thetaMax: number
}

/** One sheet: a patch of a sphere between two azimuths (phi) and two polar angles (theta). */
interface Patch {
  phiStart: number
  phiLength: number
  thetaStart: number
  thetaLength: number
  phase: number
}

const RIBOSOMES_PER_UNIT_AREA = 4.5
const RIBOSOME_STANDOFF = 0.045
const FENESTRATION = 0.12

// Same angle convention as three's SphereGeometry, so patches line up with the cutaway window.
function sphericalPoint(radius: number, phi: number, theta: number, target: Vector3): Vector3 {
  return target.set(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

// Gentle undulation so the sheets are not perfect spheres.
function ripple(phi: number, theta: number, phase: number): number {
  return 0.06 * Math.sin(5 * phi + phase) * Math.sin(7 * theta + phase * 1.7)
}

function sheet(patch: Patch, radius: number): BufferGeometry {
  const uSegments = Math.ceil(patch.phiLength * 14)
  return parametricSurface(uSegments, 24, (u, v, target) => {
    const phi = patch.phiStart + u * patch.phiLength
    const theta = patch.thetaStart + v * patch.thetaLength
    sphericalPoint(radius + ripple(phi, theta, patch.phase), phi, theta, target)
  })
}

function scatterRibosomes(patch: Patch, radius: number, rng: Rng, out: Vector3[]) {
  const cosTop = Math.cos(patch.thetaStart)
  const cosBottom = Math.cos(patch.thetaStart + patch.thetaLength)
  const area = radius * radius * patch.phiLength * (cosTop - cosBottom)
  const count = Math.round(area * RIBOSOMES_PER_UNIT_AREA)
  for (let i = 0; i < count; i++) {
    const phi = patch.phiStart + rng() * patch.phiLength
    // Uniform in cos(theta) is uniform over the sphere's surface.
    const theta = Math.acos(randomRange(rng, cosBottom, cosTop))
    out.push(sphericalPoint(radius + ripple(phi, theta, patch.phase), phi, theta, new Vector3()))
  }
}

/**
 * Rough ER as stacked cisternae: each layer is two sheets side by side with a gap between
 * them, and each sheet is a pair of membranes enclosing the lumen. Ribosomes sit on the
 * two cytosolic faces.
 */
export function buildRoughEr(spec: RoughErSpec, seed = 11): { geometry: BufferGeometry; ribosomes: Vector3[] } {
  const rng = mulberry32(seed)
  const membranes: BufferGeometry[] = []
  const ribosomes: Vector3[] = []

  for (const radius of spec.layerRadii) {
    const start = CUT_PHI_START + randomRange(rng, 0, 0.15)
    const end = CUT_PHI_START + CUT_PHI_LENGTH - randomRange(rng, 0, 0.15)
    const split = start + (end - start) * randomRange(rng, 0.35, 0.65)
    const spans = [
      [start, split - FENESTRATION],
      [split + FENESTRATION, end],
    ]
    for (const [phiStart, phiEnd] of spans) {
      const thetaStart = spec.thetaMin + randomRange(rng, 0, 0.08) * Math.PI
      const thetaEnd = spec.thetaMax - randomRange(rng, 0, 0.08) * Math.PI
      const patch: Patch = {
        phiStart,
        phiLength: phiEnd - phiStart,
        thetaStart,
        thetaLength: thetaEnd - thetaStart,
        phase: rng() * 10,
      }
      membranes.push(sheet(patch, radius), sheet(patch, radius + spec.lumen))
      scatterRibosomes(patch, radius - RIBOSOME_STANDOFF, rng, ribosomes)
      scatterRibosomes(patch, radius + spec.lumen + RIBOSOME_STANDOFF, rng, ribosomes)
    }
  }

  return { geometry: mergeParts(membranes), ribosomes }
}

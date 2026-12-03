import { type BufferGeometry, type Quaternion, Vector3 } from 'three'
import { CUT_PHI_LENGTH, CUT_PHI_START } from './cellShape'
import { mergeParts, parametricSurface } from './parametric'
import { mulberry32, randomRange, type Rng } from './seededRandom'

interface PerinuclearSpec {
  layerRadii: number[]
  lumen: number
  thetaMin: number
  thetaMax: number
}

interface StackSpec {
  position: Vector3
  quaternion: Quaternion
  halfWidth: number
  halfDepth: number
  sheets: number
}

/** A patch of a sphere between two azimuths (phi) and two polar angles (theta). */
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
const STACK_LUMEN = 0.1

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

function perinuclearSheet(patch: Patch, radius: number): BufferGeometry {
  const uSegments = Math.ceil(patch.phiLength * 14)
  return parametricSurface(uSegments, 24, (u, v, target) => {
    const phi = patch.phiStart + u * patch.phiLength
    const theta = patch.thetaStart + v * patch.thetaLength
    sphericalPoint(radius + ripple(phi, theta, patch.phase), phi, theta, target)
  })
}

function scatterOnPatch(patch: Patch, radius: number, rng: Rng, out: Vector3[]) {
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

/** Sheets wrapped around the nucleus: each layer is two sheets with a gap between them. */
function addPerinuclearEr(spec: PerinuclearSpec, rng: Rng, membranes: BufferGeometry[], ribosomes: Vector3[]) {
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
      membranes.push(perinuclearSheet(patch, radius), perinuclearSheet(patch, radius + spec.lumen))
      scatterOnPatch(patch, radius - RIBOSOME_STANDOFF, rng, ribosomes)
      scatterOnPatch(patch, radius + spec.lumen + RIBOSOME_STANDOFF, rng, ribosomes)
    }
  }
}

/** A free-standing stack of parallel cisternae, the form most hepatocyte rough ER takes. */
function addStack(stack: StackSpec, spacing: number, rng: Rng, membranes: BufferGeometry[], ribosomes: Vector3[]) {
  const curvature = randomRange(rng, -0.14, 0.14)
  const middleSheet = (stack.sheets - 1) / 2
  const phase = rng() * 10

  // Local point on a cisterna at height y; (s, t) in [-1, 1] covers a rounded outline.
  const pointAt = (s: number, t: number, y: number, extent: number, target: Vector3) => {
    // Square-to-disc mapping, so the sheet has no corners.
    const x = s * Math.sqrt(1 - (t * t) / 2) * stack.halfWidth * extent
    const z = t * Math.sqrt(1 - (s * s) / 2) * stack.halfDepth * extent
    const wave = 0.05 * Math.sin(3 * x + phase) * Math.sin(3.5 * z + phase)
    return target
      .set(x, y + curvature * x * x + wave, z)
      .applyQuaternion(stack.quaternion)
      .add(stack.position)
  }

  const area = Math.PI * stack.halfWidth * stack.halfDepth
  const ribosomesPerFace = Math.round(area * RIBOSOMES_PER_UNIT_AREA)

  for (let i = 0; i < stack.sheets; i++) {
    const middle = (i - middleSheet) * spacing
    // Cisternae shrink toward the top and bottom of the stack and vary a little, so the
    // layering shows from any angle.
    const extent = (1 - 0.3 * (Math.abs(i - middleSheet) / middleSheet) ** 2) * randomRange(rng, 0.9, 1)
    for (const side of [-1, 1]) {
      const y = middle + (side * STACK_LUMEN) / 2
      membranes.push(parametricSurface(18, 14, (u, v, target) => pointAt(u * 2 - 1, v * 2 - 1, y, extent, target)))
      for (let n = 0; n < ribosomesPerFace * extent * extent; n++) {
        ribosomes.push(pointAt(rng() * 2 - 1, rng() * 2 - 1, y + side * RIBOSOME_STANDOFF, extent, new Vector3()))
      }
    }
  }
}

/**
 * Rough ER: cisternae wrapped around the nucleus plus free-standing stacks in the cytoplasm.
 * Every cisterna is a pair of membranes enclosing the lumen, with ribosomes on the two
 * cytosolic faces.
 */
export function buildRoughEr(
  perinuclear: PerinuclearSpec,
  stacks: StackSpec[],
  stackSpacing: number,
  seed = 11,
): { geometry: BufferGeometry; ribosomes: Vector3[] } {
  const rng = mulberry32(seed)
  const membranes: BufferGeometry[] = []
  const ribosomes: Vector3[] = []

  addPerinuclearEr(perinuclear, rng, membranes, ribosomes)
  for (const stack of stacks) addStack(stack, stackSpacing, rng, membranes, ribosomes)

  return { geometry: mergeParts(membranes), ribosomes }
}

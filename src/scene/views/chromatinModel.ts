import { Quaternion, Vector3 } from 'three'
import { mulberry32 } from '../geometry/seededRandom'

// The shapes of the chromosome packing view, as pure geometry. All lengths are in nanometres.

export const BP_RISE = 0.34
export const BP_PER_TURN = 10.5
/** Radius at which the two backbones run. */
export const DNA_RADIUS = 1
// Angle between the two backbones of one base pair, measured across the minor groove.
const MINOR_GROOVE = 2.44

// A nucleosome drawn as a spool: a histone core with two turns of DNA around it.
export const CORE_RADIUS = 3.2
export const CORE_HEIGHT = 5
/** Radius of the DNA's path around the core; the DNA itself adds 1 nm either side. */
export const WRAP_RADIUS = 4.3
export const WRAP_OFFSET = 1.4
export const NUCLEOSOME_DIAMETER = 2 * (WRAP_RADIUS + DNA_RADIUS)

const Y_AXIS = new Vector3(0, 1, 0)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export interface BasePair {
  /** Where the pair meets each backbone. */
  a: Vector3
  b: Vector3
  /** Which base is on strand a: an index into the four bases. Strand b carries its partner. */
  base: number
}

/** A stretch of B-form DNA along x: a right-handed double helix with a wide and a narrow groove. */
export function doubleHelix(basePairs: number): BasePair[] {
  const rng = mulberry32(8)
  return Array.from({ length: basePairs }, (_, i) => {
    const x = (i - (basePairs - 1) / 2) * BP_RISE
    const angle = (i / BP_PER_TURN) * Math.PI * 2
    return {
      a: new Vector3(x, DNA_RADIUS * Math.cos(angle), DNA_RADIUS * Math.sin(angle)),
      b: new Vector3(x, DNA_RADIUS * Math.cos(angle + MINOR_GROOVE), DNA_RADIUS * Math.sin(angle + MINOR_GROOVE)),
      base: Math.floor(rng() * 4),
    }
  })
}

export interface Bead {
  position: Vector3
  /** Turns the y axis onto the axis the DNA winds around. */
  quaternion: Quaternion
}

/**
 * Nucleosomes along their DNA. `compaction` runs from 0, spread out as in euchromatin,
 * to 1, pushed together in a tight zigzag as in heterochromatin.
 */
export function beadString(count: number, compaction: number): Bead[] {
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1
    const position = new Vector3((i - (count - 1) / 2) * lerp(26, 9, compaction), side * lerp(3, 6.5, compaction), Math.sin(i * 1.3) * lerp(5, 1.5, compaction))
    // The discs face mostly toward the viewer, each tilted a little differently.
    const loose = 1 - 0.6 * compaction
    const axis = new Vector3(Math.sin(i * 2.1) * 0.5 * loose, Math.cos(i * 1.7) * 0.4 * loose, 1).normalize()
    return { position, quaternion: new Quaternion().setFromUnitVectors(Y_AXIS, axis) }
  })
}

export const SOLENOID = { perTurn: 6, radius: 10, pitch: 11 }

/** The string of nucleosomes coiled into a fibre along x, six to a turn. */
export function solenoid(turns: number): Bead[] {
  const { perTurn, radius, pitch } = SOLENOID
  return Array.from({ length: turns * perTurn }, (_, i) => {
    const angle = (i / perTurn) * Math.PI * 2
    const position = new Vector3((i / perTurn - turns / 2) * pitch, radius * Math.cos(angle), radius * Math.sin(angle))
    // The flat faces lie along the fibre: each disc's axis points around the coil.
    const axis = new Vector3(0.25, -Math.sin(angle), Math.cos(angle)).normalize()
    return { position, quaternion: new Quaternion().setFromUnitVectors(Y_AXIS, axis) }
  })
}

export const LOOP_LENGTH = 300
export const FIBRE_RADIUS = 15

/**
 * A fibre thrown into loops along an axis (x). Returns the fibre's path, and for each
 * loop where its base is and which way it points.
 */
export function loopPath(loops: number): { points: Vector3[]; bases: { at: Vector3; out: Vector3 }[] } {
  const points: Vector3[] = []
  const bases: { at: Vector3; out: Vector3 }[] = []
  for (let k = 0; k < loops; k++) {
    const x = (k - (loops - 1) / 2) * 60
    // Successive loops leave the axis in well-separated directions.
    const angle = k * 2.39996
    const out = new Vector3(0, Math.cos(angle), Math.sin(angle))
    const at = (along: number, away: number) => new Vector3(x + along, 0, 0).addScaledVector(out, away)
    points.push(at(-14, 22), at(-55, LOOP_LENGTH * 0.5), at(0, LOOP_LENGTH), at(55, LOOP_LENGTH * 0.5), at(14, 22))
    bases.push({ at: at(0, 22), out })
  }
  return { points, bases }
}

export const CHROMATID = { halfLength: 2100, radius: 350, centromereY: 500 }

/** Radius of a mitotic chromatid at height y: a rod with rounded ends, narrowed at the centromere. */
export function chromatidRadius(y: number): number {
  const { halfLength, radius, centromereY } = CHROMATID
  const fromEnd = Math.min(1, Math.max(0, (halfLength - Math.abs(y)) / radius))
  const cap = Math.sqrt(1 - (1 - fromEnd) ** 2)
  return radius * cap * (1 - 0.38 * Math.exp(-(((y - centromereY) / 260) ** 2)))
}

/** How far a chromatid's axis lies from its sister's side, at height y: closest at the centromere. */
export function chromatidOffset(y: number): number {
  const t = Math.min(1, Math.abs(y - CHROMATID.centromereY) / 500)
  return 225 + 230 * t * t * (3 - 2 * t)
}

import { Matrix4, Quaternion, Vector3 } from 'three'
import type { FocusTarget, Vec3 } from '../state/useAtlasStore'
import { CELL_RADIUS, insideCell, surfacePoint } from './geometry/cellShape'
import { MITOCHONDRION_RADIUS } from './geometry/mitochondrion'
import { mulberry32, randomRange, randomUnitVector } from './geometry/seededRandom'

// Where everything sits in the overview cell. Positions are generated once from a
// fixed seed, so the layout is identical on every load.
//
// Scale: the cell is 18 units across for a ~25 µm hepatocyte, so 1 µm ≈ 0.72 units.
// The nucleus and the membrane-bound organelles are drawn to that scale. Ribosomes,
// filaments, nuclear pores and ER lumens are far too small to see at it and are
// enlarged several-fold.

export const HOME_CAMERA: Vec3 = [21.5, 14, 21.5]
/** The camera's vertical field of view, in degrees. */
export const CAMERA_FOV = 40
const homeViewDirection = new Vector3(...HOME_CAMERA).normalize()

export const NUCLEUS = { center: new Vector3(0, 0, 0), radius: 3 }
export const NUCLEOLUS = { center: new Vector3(0.3, 0.15, 0.3), radius: 0.85 }

/** Perinuclear rough ER: sheets wrapped around the nucleus, between two polar angles. */
export const PERINUCLEAR_ER = {
  layerRadii: [3.45, 3.9, 4.35, 4.8],
  lumen: 0.14,
  thetaMin: Math.PI * 0.2,
  thetaMax: Math.PI * 0.8,
}
const PERINUCLEAR_ER_OUTER = PERINUCLEAR_ER.layerRadii[PERINUCLEAR_ER.layerRadii.length - 1] + PERINUCLEAR_ER.lumen
/** Radius inside which cytoskeletal filaments are routed around the nucleus and its ER. */
export const PERINUCLEAR_CLEARANCE = PERINUCLEAR_ER_OUTER + 0.6

export const CENTROSOME = { center: new Vector3(4.4, 4, -2.6) }

// A pocket kept free of organelles so the cytosol has somewhere to be pointed at.
const CYTOSOL_POCKET = new Vector3(7, 1, 0.2)

// Radius of the corridor between the home camera and the nucleus that is kept empty,
// so the cut-open nucleus is not hidden behind other organelles in the default view.
const VIEW_CORRIDOR_RADIUS = 3.3

export function inViewCorridor(p: Vector3, padding = 0): boolean {
  const along = p.dot(homeViewDirection)
  if (along < 0) return false
  const offAxis = Math.sqrt(Math.max(0, p.lengthSq() - along * along))
  return offAxis < VIEW_CORRIDOR_RADIUS + padding
}

/** True inside the nucleus or the band of rough ER sheets wrapped around it. */
export function inPerinuclearZone(p: Vector3, padding = 0): boolean {
  const distance = p.length()
  if (distance < NUCLEUS.radius + 0.4 + padding) return true
  if (distance > PERINUCLEAR_ER_OUTER + 0.3 + padding) return false
  return Math.abs(p.y) / distance < Math.cos(PERINUCLEAR_ER.thetaMin - 0.12)
}

// ---- Packing -------------------------------------------------------------------------
// Everything that takes up space is recorded as a capsule (a sphere is a capsule of zero
// length), so elongated organelles can pack closely without overlapping.

interface Capsule {
  a: Vector3
  b: Vector3
  radius: number
  /** Bounding sphere, for a cheap first test before the exact one. */
  middle: Vector3
  reach: number
}

function capsule(a: Vector3, b: Vector3, radius: number): Capsule {
  return { a, b, radius, middle: a.clone().lerp(b, 0.5), reach: a.distanceTo(b) / 2 + radius }
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const EPSILON = 1e-9
const d1 = new Vector3()
const d2 = new Vector3()
const r = new Vector3()
const c1 = new Vector3()
const c2 = new Vector3()

/** Shortest distance between segments p1–q1 and p2–q2. */
function segmentDistance(p1: Vector3, q1: Vector3, p2: Vector3, q2: Vector3): number {
  d1.subVectors(q1, p1)
  d2.subVectors(q2, p2)
  r.subVectors(p1, p2)
  const a = d1.lengthSq()
  const e = d2.lengthSq()
  const f = d2.dot(r)
  let s = 0
  let t = 0
  if (a > EPSILON && e > EPSILON) {
    const c = d1.dot(r)
    const b = d1.dot(d2)
    const denominator = a * e - b * b
    s = denominator > EPSILON ? clamp01((b * f - c * e) / denominator) : 0
    t = (b * s + f) / e
    if (t < 0) {
      t = 0
      s = clamp01(-c / a)
    } else if (t > 1) {
      t = 1
      s = clamp01((b - c) / a)
    }
  } else if (a > EPSILON) {
    s = clamp01(-d1.dot(r) / a)
  } else if (e > EPSILON) {
    t = clamp01(f / e)
  }
  c1.copy(p1).addScaledVector(d1, s)
  c2.copy(p2).addScaledVector(d2, t)
  return c1.distanceTo(c2)
}

const rng = mulberry32(7)
const occupied: Capsule[] = []
const sphere = (center: Vector3, radius: number) => capsule(center, center, radius)

function isFree(candidate: Capsule): boolean {
  const { a, b, radius, middle, reach } = candidate
  for (const end of a === b ? [a] : [a, b]) {
    if (!insideCell(end, radius + 0.45) || inPerinuclearZone(end, radius) || inViewCorridor(end, radius)) return false
  }
  return occupied.every(
    (other) =>
      middle.distanceTo(other.middle) > reach + other.reach ||
      segmentDistance(a, b, other.a, other.b) > radius + other.radius,
  )
}

function randomPointInCell(): Vector3 {
  return new Vector3(
    randomRange(rng, -CELL_RADIUS, CELL_RADIUS),
    randomRange(rng, -CELL_RADIUS, CELL_RADIUS),
    randomRange(rng, -CELL_RADIUS, CELL_RADIUS),
  )
}

/**
 * Rejection-sample up to `count` free capsules of the shape `make` returns for a random
 * centre. With `reserve`, each one keeps later organelles out of its space.
 */
function pack(count: number, make: (center: Vector3) => Capsule, reserve = true): Capsule[] {
  const placed: Capsule[] = []
  for (let attempt = 0; placed.length < count && attempt < count * 80; attempt++) {
    const candidate = make(randomPointInCell())
    if (!isFree(candidate)) continue
    placed.push(candidate)
    if (reserve) occupied.push(candidate)
  }
  return placed
}

const packSpheres = (count: number, radius: () => number, reserve = true) =>
  pack(count, (center) => sphere(center, radius()), reserve)

// ---- Organelles ----------------------------------------------------------------------

export interface Body {
  position: Vector3
  quaternion: Quaternion
  scale: Vector3
  /** Radius of the sphere the camera frames when this body is focused. */
  radius: number
}

const Y_AXIS = new Vector3(0, 1, 0)
const randomOrientation = () => new Quaternion().setFromUnitVectors(Y_AXIS, randomUnitVector(rng))

function sphereBodies(capsules: Capsule[], gap: number): Body[] {
  return capsules.map(({ a, radius }) => {
    const size = radius - gap
    return { position: a, quaternion: new Quaternion(), scale: new Vector3(size, size, size), radius: size * 1.7 }
  })
}

/** Golgi stacks. The first is the large juxtanuclear one; `normal` points to its trans face. */
export interface GolgiStack {
  center: Vector3
  normal: Vector3
  scale: number
}

const mainGolgiNormal = new Vector3(0.3, 0.9, 0.35).normalize()
const GOLGI_RADIUS = 1.9
occupied.push(
  sphere(mainGolgiNormal.clone().multiplyScalar(5.5), GOLGI_RADIUS + 0.2),
  sphere(CENTROSOME.center, 0.6),
  sphere(CYTOSOL_POCKET, 1.1),
)
export const golgiStacks: GolgiStack[] = [
  { center: mainGolgiNormal.clone().multiplyScalar(5.5), normal: mainGolgiNormal, scale: 1 },
  ...packSpheres(2, () => GOLGI_RADIUS * 0.65).map(({ a }) => ({ center: a, normal: randomUnitVector(rng), scale: 0.6 })),
]
export const GOLGI_FOCUS_RADIUS = GOLGI_RADIUS + 0.3

/** Smooth ER fills several zones with a tubular network. The first is placed in view of the home camera. */
export interface Zone {
  center: Vector3
  radius: number
}

const frontSmoothErZone: Zone = { center: new Vector3(5.6, -4.4, 4.6), radius: 2.3 }
occupied.push(sphere(frontSmoothErZone.center, frontSmoothErZone.radius))
export const smoothErZones: Zone[] = [
  frontSmoothErZone,
  ...packSpheres(5, () => randomRange(rng, 1.7, 2.3)).map(({ a, radius }) => ({ center: a, radius })),
]

/** A stack of parallel rough ER cisternae, flat in its local x–z plane. */
export interface ErStack {
  position: Vector3
  quaternion: Quaternion
  halfWidth: number
  halfDepth: number
  sheets: number
}

export const ER_STACK_SPACING = 0.24
export const erStacks: ErStack[] = Array.from({ length: 12 }, () => ({
  halfWidth: randomRange(rng, 1.4, 1.9),
  halfDepth: randomRange(rng, 1, 1.25),
  sheets: 6 + Math.floor(rng() * 4),
})).flatMap((shape) => {
  const quaternion = randomOrientation()
  const along = new Vector3(1, 0, 0).applyQuaternion(quaternion)
  // Reserve the slab as a capsule lying along its long axis.
  const reach = shape.halfWidth - shape.halfDepth
  const placed = pack(1, (center) =>
    capsule(
      center.clone().addScaledVector(along, -reach),
      center.clone().addScaledVector(along, reach),
      shape.halfDepth + 0.1,
    ),
  )
  return placed.map(({ middle }) => ({ ...shape, quaternion, position: middle }))
})

export const lipidDroplets: Body[] = sphereBodies(packSpheres(7, () => randomRange(rng, 0.5, 0.85)), 0.05)
export const endosomes: Body[] = sphereBodies(packSpheres(16, () => randomRange(rng, 0.3, 0.42)), 0.04)

// Mitochondria are capsules about 1.1 µm across. The unit geometry has a 1-unit
// mid-section; `stretch` scales its length.
export const mitochondria: Body[] = pack(240, (center) => {
  const stretch = randomRange(rng, 0.7, 1.4)
  const direction = randomUnitVector(rng)
  const reach = (0.5 + MITOCHONDRION_RADIUS) * stretch - MITOCHONDRION_RADIUS
  return capsule(
    center.clone().addScaledVector(direction, -reach),
    center.clone().addScaledVector(direction, reach),
    MITOCHONDRION_RADIUS + 0.12,
  )
}).map(({ a, b, middle }) => {
  const axis = b.clone().sub(a)
  const stretch = (axis.length() / 2 + MITOCHONDRION_RADIUS) / (0.5 + MITOCHONDRION_RADIUS)
  return {
    position: middle,
    quaternion: new Quaternion().setFromUnitVectors(Y_AXIS, axis.normalize()),
    scale: new Vector3(1, stretch, 1),
    radius: 1.15,
  }
})

const OPEN_MITOCHONDRIA = 7

/**
 * Indices of the mitochondria drawn cut open in the overview, so that their cristae show:
 * the ones nearest the home camera whose long axis lies across the view. Each is rolled
 * about its axis so the cut face is toward that camera.
 */
export const openMitochondria: number[] = mitochondria
  .map((body, index) => ({ body, index, axis: Y_AXIS.clone().applyQuaternion(body.quaternion) }))
  .filter(({ axis }) => Math.abs(axis.dot(homeViewDirection)) < 0.55)
  .sort((a, b) => b.body.position.dot(homeViewDirection) - a.body.position.dot(homeViewDirection))
  .slice(0, OPEN_MITOCHONDRIA)
  .map(({ body, index, axis }) => {
    const facing = homeViewDirection.clone().addScaledVector(axis, -axis.dot(homeViewDirection)).normalize()
    const across = new Vector3().crossVectors(axis, facing)
    body.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(across, axis, facing))
    return index
  })

export const lysosomes: Body[] = sphereBodies(packSpheres(40, () => randomRange(rng, 0.32, 0.46)), 0.04)
export const peroxisomes: Body[] = sphereBodies(packSpheres(70, () => randomRange(rng, 0.24, 0.32)), 0.04)

/** Clusters of points around the given centres, each laid out by `offsetAt` in a random frame. */
function clusters(centers: Vector3[], perCluster: number, offsetAt: (index: number) => Vector3): Vector3[] {
  return centers.flatMap((center) => {
    const frame = randomOrientation()
    return Array.from({ length: perCluster }, (_, i) => offsetAt(i).applyQuaternion(frame).add(center))
  })
}

// Transport vesicles: a swarm leaving the trans face of the main Golgi stack, and others
// in transit through the cytoplasm.
const VESICLE_RADIUS = 0.12
const mainGolgi = golgiStacks[0]
export const transportVesicles: Vector3[] = [
  ...Array.from({ length: 40 }, () =>
    mainGolgi.center
      .clone()
      .addScaledVector(mainGolgi.normal, randomRange(rng, 1.1, 2.4))
      .addScaledVector(randomUnitVector(rng), randomRange(rng, 0, 1.3)),
  ).filter((p) => insideCell(p, 0.6)),
  ...packSpheres(110, () => VESICLE_RADIUS + 0.05).map(({ a }) => a),
]

const polysomeCenters = packSpheres(220, () => 0.3, false).map(({ a }) => a)
/** Free ribosomes, drawn as polysomes: short helices of ribosomes along one mRNA. */
export const freeRibosomes: Vector3[] = clusters(polysomeCenters, 9, (i) => {
  const angle = i * 0.75
  return new Vector3(Math.cos(angle) * 0.2, (i - 4) * 0.075, Math.sin(angle) * 0.2)
})

// Glycogen sits mostly among the smooth ER tubules, with some scattered elsewhere.
const glycogenCenters = [
  ...smoothErZones.flatMap((zone) =>
    Array.from({ length: 36 }, () =>
      zone.center.clone().addScaledVector(randomUnitVector(rng), zone.radius * 1.1 * Math.cbrt(rng())),
    ).filter((p) => insideCell(p, 0.6)),
  ),
  ...packSpheres(70, () => 0.25, false).map(({ a }) => a),
]
/** Glycogen granules, drawn as small rosettes. */
export const glycogenGranules: Vector3[] = clusters(glycogenCenters, 6, () => randomUnitVector(rng).multiplyScalar(0.11))

// ---- Labels --------------------------------------------------------------------------

export interface LabelAnchor {
  position: Vec3
  focus: FocusTarget
}

function anchor(organelleId: string, position: Vector3, center: Vector3, radius: number, instance = 0): LabelAnchor {
  return { position: position.toArray(), focus: { organelleId, instance, center: center.toArray(), radius } }
}

function indexToward<T>(items: T[], positionOf: (item: T) => Vector3, direction: Vector3): number {
  const scores = items.map((item) => positionOf(item).dot(direction))
  return scores.indexOf(Math.max(...scores))
}

/** Label the instance that sits furthest along `direction`, so labels spread out in the default view. */
function anchorToward(organelleId: string, bodies: Body[], direction: Vector3): LabelAnchor {
  const instance = indexToward(bodies, (body) => body.position, direction)
  const body = bodies[instance]
  return anchor(organelleId, body.position, body.position, body.radius, instance)
}

const membranePoint = surfacePoint(new Vector3(-0.55, 0.8, 0.5))
// A stretch of microtubules between the centrosome and the cortex.
const cytoskeletonPoint = CENTROSOME.center.clone().lerp(surfacePoint(new Vector3(1, 0.2, -0.9), 0.95), 0.55)
const labelledErStack = erStacks[indexToward(erStacks, (stack) => stack.position, new Vector3(-0.6, 0.1, 1))]
const polysome = polysomeCenters[indexToward(polysomeCenters, (p) => p, new Vector3(0.1, 0.5, 1))]
const vesicle = transportVesicles[indexToward(transportVesicles, (p) => p, new Vector3(-0.2, 1, 0.6))]
const glycogenRosette = glycogenCenters[indexToward(glycogenCenters, (p) => p, new Vector3(0.9, -0.6, 0.6))]

/** Where each organelle's label sits and what clicking it focuses. */
export const labelAnchors: Record<string, LabelAnchor> = {
  'plasma-membrane': anchor('plasma-membrane', membranePoint, membranePoint, 2.6),
  cytosol: anchor('cytosol', CYTOSOL_POCKET, CYTOSOL_POCKET, 2.4),
  nucleus: anchor('nucleus', new Vector3(-0.3, 0.85, 0.45).setLength(NUCLEUS.radius), NUCLEUS.center, NUCLEUS.radius * 1.1),
  nucleolus: anchor('nucleolus', NUCLEOLUS.center.clone().add(new Vector3(0.45, 0.45, 0.45)), NUCLEOLUS.center, 1),
  'rough-er': anchor('rough-er', labelledErStack.position, labelledErStack.position, 2),
  'smooth-er': anchor('smooth-er', frontSmoothErZone.center, frontSmoothErZone.center, frontSmoothErZone.radius + 0.3),
  golgi: anchor('golgi', mainGolgi.center.clone().addScaledVector(mainGolgi.normal, 0.9), mainGolgi.center, GOLGI_FOCUS_RADIUS),
  mitochondrion: anchorToward('mitochondrion', mitochondria, new Vector3(1, -0.3, 0.2)),
  lysosome: anchorToward('lysosome', lysosomes, new Vector3(0.25, -0.5, 1)),
  peroxisome: anchorToward('peroxisome', peroxisomes, new Vector3(1, -0.1, -0.7)),
  ribosome: anchor('ribosome', polysome, polysome, 0.9),
  endosome: anchorToward('endosome', endosomes, new Vector3(-1, 0, 0.5)),
  vesicle: anchor('vesicle', vesicle, vesicle, 0.9),
  'lipid-droplet': anchorToward('lipid-droplet', lipidDroplets, new Vector3(1, 0.3, 0.1)),
  glycogen: anchor('glycogen', glycogenRosette, glycogenRosette, 0.9),
  centrosome: anchor('centrosome', CENTROSOME.center, CENTROSOME.center, 0.9),
  cytoskeleton: anchor('cytoskeleton', cytoskeletonPoint, cytoskeletonPoint, 2.2),
}

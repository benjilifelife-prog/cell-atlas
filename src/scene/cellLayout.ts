import { Quaternion, Vector3 } from 'three'
import type { FocusTarget, Vec3 } from '../state/useAtlasStore'
import { CELL_RADIUS, insideCell, surfacePoint } from './geometry/cellShape'
import { mulberry32, randomRange, randomUnitVector } from './geometry/seededRandom'

// Where everything sits in the overview cell. Positions are generated once from a
// fixed seed, so the layout is identical on every load.

export const HOME_CAMERA: Vec3 = [21.5, 14, 21.5]
const homeViewDirection = new Vector3(...HOME_CAMERA).normalize()

export const NUCLEUS = { center: new Vector3(0, 0, 0), radius: 3 }
export const NUCLEOLUS = { center: new Vector3(0.3, 0.15, 0.3), radius: 0.85 }

/** Rough ER: concentric double-membrane sheets around the nucleus, between two polar angles. */
export const ROUGH_ER = {
  layerRadii: [3.5, 3.95, 4.4, 4.85, 5.3],
  lumen: 0.17,
  thetaMin: Math.PI * 0.22,
  thetaMax: Math.PI * 0.78,
}
const ROUGH_ER_OUTER = ROUGH_ER.layerRadii[ROUGH_ER.layerRadii.length - 1] + ROUGH_ER.lumen

const golgiDirection = new Vector3(0.3, 0.9, 0.35).normalize()
export const GOLGI = { center: golgiDirection.clone().multiplyScalar(6.3), normal: golgiDirection, radius: 1.9 }
export const SMOOTH_ER = { center: new Vector3(5.8, -4.2, 4.8), radius: 2.6 }
export const CENTROSOME = { center: new Vector3(4.4, 4, -2.6) }
/** Radius inside which cytoskeletal filaments are routed around the nucleus and rough ER. */
export const PERINUCLEAR_CLEARANCE = ROUGH_ER_OUTER + 0.6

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
  if (distance > ROUGH_ER_OUTER + 0.3 + padding) return false
  return Math.abs(p.y) / distance < Math.cos(ROUGH_ER.thetaMin - 0.12)
}

interface Sphere {
  center: Vector3
  radius: number
}

const rng = mulberry32(7)
const occupied: Sphere[] = [
  { center: GOLGI.center, radius: GOLGI.radius + 0.3 },
  { center: SMOOTH_ER.center, radius: SMOOTH_ER.radius + 0.1 },
  { center: CENTROSOME.center, radius: 0.6 },
  { center: CYTOSOL_POCKET, radius: 1.1 },
]

function isFree(p: Vector3, radius: number): boolean {
  return (
    insideCell(p, radius + 0.5) &&
    !inPerinuclearZone(p, radius) &&
    !inViewCorridor(p, radius) &&
    occupied.every((sphere) => sphere.center.distanceTo(p) > sphere.radius + radius)
  )
}

/** Rejection-sample `count` free points; `reserve` keeps later organelles out of the same space. */
function scatter(count: number, radius: number, reserve = true): Vector3[] {
  const points: Vector3[] = []
  for (let attempt = 0; points.length < count && attempt < count * 500; attempt++) {
    const p = new Vector3(
      randomRange(rng, -CELL_RADIUS, CELL_RADIUS),
      randomRange(rng, -CELL_RADIUS, CELL_RADIUS),
      randomRange(rng, -CELL_RADIUS, CELL_RADIUS),
    )
    if (!isFree(p, radius)) continue
    points.push(p)
    if (reserve) occupied.push({ center: p, radius })
  }
  return points
}

export interface Body {
  position: Vector3
  quaternion: Quaternion
  scale: Vector3
  /** Radius of the sphere the camera frames when this body is focused. */
  radius: number
}

const Y_AXIS = new Vector3(0, 1, 0)
const randomOrientation = () => new Quaternion().setFromUnitVectors(Y_AXIS, randomUnitVector(rng))

export const mitochondria: Body[] = scatter(38, 1.05).map((position) => ({
  position,
  quaternion: randomOrientation(),
  scale: new Vector3(1, randomRange(rng, 0.8, 1.3), 1),
  radius: 1.1,
}))

function spheres(count: number, minRadius: number, maxRadius: number): Body[] {
  return scatter(count, maxRadius + 0.1).map((position) => {
    const size = randomRange(rng, minRadius, maxRadius)
    return { position, quaternion: new Quaternion(), scale: new Vector3(size, size, size), radius: size * 1.6 }
  })
}

export const lysosomes: Body[] = spheres(12, 0.34, 0.46)
export const peroxisomes: Body[] = spheres(12, 0.25, 0.33)

/** Clusters of points around scattered centres, each cluster laid out by `offsetAt` in a random frame. */
function clusters(count: number, perCluster: number, offsetAt: (index: number) => Vector3) {
  const centers = scatter(count, 0.35, false)
  const points = centers.flatMap((center) => {
    const frame = randomOrientation()
    return Array.from({ length: perCluster }, (_, i) => offsetAt(i).applyQuaternion(frame).add(center))
  })
  return { centers, points }
}

/** Free ribosomes, drawn as polysomes: short helices of ribosomes along one mRNA. */
export const freeRibosomes = clusters(150, 9, (i) => {
  const angle = i * 0.75
  return new Vector3(Math.cos(angle) * 0.2, (i - 4) * 0.075, Math.sin(angle) * 0.2)
})

/** Glycogen granules, drawn as small rosettes. */
export const glycogenGranules = clusters(90, 6, () => randomUnitVector(rng).multiplyScalar(0.11)).points

export interface LabelAnchor {
  position: Vec3
  focus: FocusTarget
}

function anchor(organelleId: string, position: Vector3, center: Vector3, radius: number, instance = 0): LabelAnchor {
  return { position: position.toArray(), focus: { organelleId, instance, center: center.toArray(), radius } }
}

/** Label the instance that sits furthest along `direction`, so labels spread out in the default view. */
function anchorToward(organelleId: string, bodies: Body[], direction: Vector3): LabelAnchor {
  const scores = bodies.map((body) => body.position.dot(direction))
  const instance = scores.indexOf(Math.max(...scores))
  const body = bodies[instance]
  return anchor(organelleId, body.position, body.position, body.radius, instance)
}

function nearestTo(points: Vector3[], target: Vector3): Vector3 {
  return points.reduce((best, p) => (p.distanceTo(target) < best.distanceTo(target) ? p : best))
}

const membranePoint = surfacePoint(new Vector3(-0.55, 0.8, 0.5))
const roughErPoint = new Vector3(-1.5, -0.4, 4.3)
const polysome = nearestTo(freeRibosomes.centers, new Vector3(2.5, 1.5, 7.5))

/** Where each organelle's label sits and what clicking it (or the organelle) focuses. */
export const labelAnchors: Record<string, LabelAnchor> = {
  'plasma-membrane': anchor('plasma-membrane', membranePoint, membranePoint, 2.6),
  cytosol: anchor('cytosol', CYTOSOL_POCKET, CYTOSOL_POCKET, 2.4),
  nucleus: anchor('nucleus', new Vector3(-0.3, 0.85, 0.45).setLength(NUCLEUS.radius), NUCLEUS.center, NUCLEUS.radius * 1.1),
  nucleolus: anchor('nucleolus', NUCLEOLUS.center.clone().add(new Vector3(0.45, 0.45, 0.45)), NUCLEOLUS.center, 1),
  'rough-er': anchor('rough-er', roughErPoint.clone().setLength(ROUGH_ER_OUTER), roughErPoint, 2.4),
  'smooth-er': anchor('smooth-er', SMOOTH_ER.center, SMOOTH_ER.center, SMOOTH_ER.radius + 0.4),
  golgi: anchor('golgi', GOLGI.center.clone().addScaledVector(GOLGI.normal, 0.9), GOLGI.center, GOLGI.radius + 0.3),
  mitochondrion: anchorToward('mitochondrion', mitochondria, new Vector3(1, -0.3, 0.2)),
  lysosome: anchorToward('lysosome', lysosomes, new Vector3(0.25, -0.5, 1)),
  peroxisome: anchorToward('peroxisome', peroxisomes, new Vector3(1, 0.5, -0.6)),
  ribosome: anchor('ribosome', polysome, polysome, 0.9),
  cytoskeleton: anchor('cytoskeleton', CENTROSOME.center, CENTROSOME.center, 1.6),
}

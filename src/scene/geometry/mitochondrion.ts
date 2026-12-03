import {
  type BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Path,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeParts, parametricSurface } from './parametric'
import { mulberry32, randomRange } from './seededRandom'

// A mitochondrion in its own frame: a capsule along y with a 1-unit mid-section, bowed
// slightly along x into a bean shape. The overview draws the closed capsule; the interior
// view draws the same shape cut in half along its length (the half with z > 0 removed),
// like the classic textbook section.

export const MITOCHONDRION_RADIUS = 0.4
const HALF_MID = 0.5
const BEND = 0.14

// Radii of the layers seen on the cut face, from the outside in.
const OUTER_MEMBRANE_INNER = 0.384
const INNER_MEMBRANE_OUTER = 0.361
const INNER_RADIUS = 0.345

const CRISTA_COUNT = 9
const CRISTA_SPACING = 0.155
const CRISTA_THICKNESS = 0.05

const bend = (y: number) => BEND * y * y

/** The closed capsule used for every mitochondrion in the overview. */
export function createMitochondrionGeometry(): BufferGeometry {
  const geometry = new CapsuleGeometry(MITOCHONDRION_RADIUS, HALF_MID * 2, 8, 20, 8)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    position.setX(i, position.getX(i) + bend(position.getY(i)))
  }
  return geometry
}

/** Outline of a capsule of the given radius; t in [0, 1] runs from the bottom tip to the top tip. */
function profile(t: number, radius: number): { rho: number; y: number } {
  const cap = (Math.PI / 2) * radius
  const s = t * (2 * cap + 2 * HALF_MID)
  if (s < cap) {
    const angle = s / radius
    return { rho: radius * Math.sin(angle), y: -HALF_MID - radius * Math.cos(angle) }
  }
  if (s < cap + 2 * HALF_MID) return { rho: radius, y: s - cap - HALF_MID }
  const angle = (s - cap - 2 * HALF_MID) / radius
  return { rho: radius * Math.cos(angle), y: HALF_MID + radius * Math.sin(angle) }
}

/** The back half (z ≤ 0) of a capsule shell. */
function halfShell(radius: number): BufferGeometry {
  return parametricSurface(28, 44, (u, v, target) => {
    const { rho, y } = profile(v, radius)
    const phi = Math.PI * (1 + u)
    target.set(rho * Math.cos(phi) + bend(y), y, rho * Math.sin(phi))
  })
}

function outline(radius: number): Vector2[] {
  const steps = 48
  const right = Array.from({ length: steps + 1 }, (_, i) => profile(i / steps, radius))
  return [
    ...right.map(({ rho, y }) => new Vector2(rho + bend(y), y)),
    ...right.reverse().map(({ rho, y }) => new Vector2(-rho + bend(y), y)),
  ]
}

/** Flat band on the cut face (the z = 0 plane) between two capsule outlines. */
function cutBand(outerRadius: number, innerRadius: number): BufferGeometry {
  const shape = new Shape(outline(outerRadius))
  shape.holes.push(new Path(outline(innerRadius)))
  return new ShapeGeometry(shape)
}

/** Distance from the axis to the inner membrane at height y. */
function innerRadiusAt(y: number): number {
  const beyond = Math.abs(y) - HALF_MID
  return beyond <= 0 ? INNER_RADIUS : Math.sqrt(Math.max(0, INNER_RADIUS ** 2 - beyond ** 2))
}

interface Crista {
  y: number
  /** Radius of the inner membrane where the crista attaches. */
  radius: number
  /** +1 or -1: the side (along x) on which the crista stops short of the wall. */
  openSide: number
  /** x of its free edge, before the bend. */
  edge: number
}

const cristae: Crista[] = (() => {
  const rng = mulberry32(61)
  return Array.from({ length: CRISTA_COUNT }, (_, i) => {
    const y = (i - (CRISTA_COUNT - 1) / 2) * CRISTA_SPACING
    const radius = innerRadiusAt(y)
    const openSide = i % 2 === 0 ? -1 : 1
    return { y, radius, openSide, edge: openSide * radius * randomRange(rng, 0.3, 0.5) }
  })
})()

/**
 * One crista: a shelf of inner membrane that grows from one wall and stops short of the
 * other. Only its back half is built, so its cut edge lies on the cut face.
 */
function cristaPlate({ y, radius, openSide, edge }: Crista): BufferGeometry {
  // Half-disc in the (x, z) plane, built for a crista open toward +x and mirrored if not.
  const reach = Math.abs(edge)
  const depth = Math.sqrt(radius ** 2 - reach ** 2)
  const points = [new Vector2(reach, 0), new Vector2(reach, -depth)]
  const startAngle = Math.atan2(-depth, reach)
  const arcSteps = 20
  for (let i = 1; i <= arcSteps; i++) {
    const angle = startAngle + (-Math.PI - startAngle) * (i / arcSteps)
    points.push(new Vector2(radius * Math.cos(angle), radius * Math.sin(angle)))
  }
  const shape = new Shape(points.map((p) => new Vector2(p.x * openSide, p.y)))

  const plate = new ExtrudeGeometry(shape, {
    depth: CRISTA_THICKNESS,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  })
  // Extrusion runs along z; lay the plate flat so its thickness is along y.
  return plate.rotateX(Math.PI / 2).translate(bend(y), y + CRISTA_THICKNESS / 2, 0)
}

/** F1 heads of ATP synthase: rows along the free edge of each crista, on both faces. */
function atpSynthaseHeads(): Vector3[] {
  return cristae.flatMap(({ y, radius, openSide, edge }) => {
    const depth = Math.sqrt(radius ** 2 - edge ** 2)
    const perRow = 6
    return [-1, 1].flatMap((face) =>
      Array.from({ length: perRow }, (_, i) => {
        const z = -depth * ((i + 0.5) / perRow)
        return new Vector3(edge - openSide * 0.025 + bend(y), y + face * (CRISTA_THICKNESS / 2 + 0.022), z)
      }),
    )
  })
}

/** Heights of the matrix-filled gaps between neighbouring cristae. */
const gapHeights = cristae.slice(1).map((crista, i) => (crista.y + cristae[i].y) / 2)

/** Dense granules scattered through the matrix, between the cristae. */
function matrixGranules(): Vector3[] {
  const rng = mulberry32(67)
  return Array.from({ length: 60 }, () => {
    const y = gapHeights[Math.floor(rng() * gapHeights.length)] + randomRange(rng, -0.03, 0.03)
    const radius = innerRadiusAt(y) * 0.85 * Math.sqrt(rng())
    const angle = Math.PI * (1 + rng())
    return new Vector3(radius * Math.cos(angle) + bend(y), y, radius * Math.sin(angle))
  })
}

/** Mitochondrial DNA: small closed loops lying in the matrix. */
function nucleoids(): BufferGeometry {
  const rng = mulberry32(71)
  const loops = [gapHeights[2], gapHeights[5]].map((y, n) => {
    const center = new Vector3(bend(y) + (n === 0 ? 0.08 : -0.1), y, -0.17)
    const points = Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2
      const r = randomRange(rng, 0.045, 0.07)
      return center.clone().add(new Vector3(r * Math.cos(angle), randomRange(rng, -0.012, 0.012), r * Math.sin(angle)))
    })
    return new TubeGeometry(new CatmullRomCurve3(points, true), 60, 0.005, 5, true)
  })
  return mergeParts(loops)
}

/**
 * Points in each sub-compartment where a reaction node can sit, all on or just in front of
 * the cut face so they are visible. Keys are the sub-compartment ids from the data.
 */
function anchorSlots(): Record<string, Vector3[]> {
  const front = 0.02
  const wallHeights = [-0.4, 0.4, -0.2, 0.2, 0]
  const onWalls = (radius: number) =>
    wallHeights.flatMap((y) => [1, -1].map((side) => new Vector3(side * radius + bend(y), y, front)))

  return {
    'outer-membrane': onWalls((MITOCHONDRION_RADIUS + OUTER_MEMBRANE_INNER) / 2),
    'intermembrane-space': onWalls((OUTER_MEMBRANE_INNER + INNER_MEMBRANE_OUTER) / 2),
    // On the cut edge of each crista near the wall it grows from, then on the stretch of
    // inner membrane that lines the envelope.
    'inner-membrane': [
      ...cristae.map(({ y, radius, openSide }) => new Vector3(-openSide * radius * 0.7 + bend(y), y, front)),
      ...onWalls((INNER_MEMBRANE_OUTER + INNER_RADIUS) / 2),
    ],
    // In the gaps between cristae: two per gap, clear of the markers on the cristae.
    matrix: gapHeights.flatMap((y, i) => {
      const first = i % 2 === 0 ? -1 : 1
      return [first, -first].map((side) => new Vector3(side * 0.07 + bend(y), y, -0.06))
    }),
  }
}

export interface MitochondrionInterior {
  outerMembrane: BufferGeometry
  /** Back wall of the matrix: the inner boundary membrane seen from inside. */
  matrixWall: BufferGeometry
  outerMembraneCut: BufferGeometry
  intermembraneSpaceCut: BufferGeometry
  innerMembraneCut: BufferGeometry
  cristae: BufferGeometry
  nucleoids: BufferGeometry
  atpSynthaseHeads: Vector3[]
  matrixGranules: Vector3[]
  anchorSlots: Record<string, Vector3[]>
}

let cachedInterior: MitochondrionInterior | undefined

/** The parts of the opened mitochondrion. Built once and shared by every copy drawn. */
export function mitochondrionInterior(): MitochondrionInterior {
  return (cachedInterior ??= {
    outerMembrane: halfShell(MITOCHONDRION_RADIUS),
    matrixWall: halfShell(INNER_RADIUS),
    outerMembraneCut: cutBand(MITOCHONDRION_RADIUS, OUTER_MEMBRANE_INNER),
    intermembraneSpaceCut: cutBand(OUTER_MEMBRANE_INNER, INNER_MEMBRANE_OUTER),
    innerMembraneCut: cutBand(INNER_MEMBRANE_OUTER, INNER_RADIUS),
    cristae: mergeParts(cristae.map(cristaPlate)),
    nucleoids: nucleoids(),
    atpSynthaseHeads: atpSynthaseHeads(),
    matrixGranules: matrixGranules(),
    anchorSlots: anchorSlots(),
  })
}

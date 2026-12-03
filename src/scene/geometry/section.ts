import {
  type BufferGeometry,
  ExtrudeGeometry,
  LineCurve3,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeParts, parametricSurface } from './parametric'
import type { Rng } from './seededRandom'

// Building blocks for interior views. Every interior model is built in a unit frame with
// x to the right, y up and z toward the viewer, and is cut along the z = 0 plane: the
// half in front (z > 0) is removed, so the cut face looks straight at the camera.

/** Back half (z ≤ 0) of a sphere. `lump` scales the radius per direction for an uneven surface. */
export function halfSphere(radius: number, lump?: (direction: Vector3) => number): BufferGeometry {
  return parametricSurface(40, 28, (u, v, target) => {
    const phi = Math.PI * (1 + u)
    const theta = Math.PI * v
    target.set(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi))
    target.multiplyScalar(radius * (lump ? lump(target) : 1))
  })
}

/** Flat cut face of a lumpy half-sphere made with the same `lump`. */
export function lumpyCutFace(radius: number, lump: (direction: Vector3) => number): BufferGeometry {
  const direction = new Vector3()
  const outline = Array.from({ length: 72 }, (_, i) => {
    const angle = (i / 72) * Math.PI * 2
    direction.set(Math.cos(angle), Math.sin(angle), 0)
    return new Vector2(direction.x, direction.y).multiplyScalar(radius * lump(direction))
  })
  return new ShapeGeometry(new Shape(outline))
}

/** Outline of a stadium (a rectangle with round ends), optionally bowed along its length. */
function stadium(halfLength: number, halfHeight: number, bow: number): Vector2[] {
  const points: Vector2[] = []
  const arcSteps = 14
  // Right end from bottom to top, then left end from top to bottom.
  for (const [centre, startAngle] of [
    [halfLength, -Math.PI / 2],
    [-halfLength, Math.PI / 2],
  ]) {
    for (let i = 0; i <= arcSteps; i++) {
      const angle = startAngle + (Math.PI * i) / arcSteps
      points.push(new Vector2(centre + halfHeight * Math.cos(angle), halfHeight * Math.sin(angle)))
    }
  }
  return points.map((p) => p.setY(p.y + bow * p.x * p.x))
}

export interface CisternaSection {
  /** The membrane, running back from the cut face. */
  membrane: BufferGeometry
  /** The lumen as seen on the cut face, set slightly back. */
  lumen: BufferGeometry
}

/**
 * A flattened membrane sac (an ER or Golgi cisterna) cut across: on the cut face it is a
 * long loop of membrane around the lumen. `bow` curves it; `y` places it in the stack.
 */
export function cisternaSection(
  halfLength: number,
  halfHeight: number,
  wall: number,
  bow: number,
  depth: number,
  y: number,
): CisternaSection {
  const outer = stadium(halfLength, halfHeight, bow)
  const inner = stadium(halfLength, halfHeight - wall, bow)
  const loop = new Shape(outer)
  loop.holes.push(new Path(inner))
  return {
    membrane: new ExtrudeGeometry(loop, { depth, bevelEnabled: false }).translate(0, y, -depth),
    lumen: new ShapeGeometry(new Shape(inner)).translate(0, y, -0.04),
  }
}

/** Back half of a torus lying in the cut plane: a ring-shaped tubule opened along its length. */
export function halfTorus(ringRadius: number, tubeRadius: number): BufferGeometry {
  return parametricSurface(72, 14, (u, v, target) => {
    const around = Math.PI * 2 * u
    const across = Math.PI * (1 + v)
    const fromAxis = ringRadius + tubeRadius * Math.cos(across)
    target.set(fromAxis * Math.cos(around), fromAxis * Math.sin(around), tubeRadius * Math.sin(across))
  })
}

/** A protein drawn as a clump of overlapping spheres, each given as [x, y, z, radius]. */
export function lump(spheres: [number, number, number, number][]): BufferGeometry {
  return mergeParts(spheres.map(([x, y, z, radius]) => new SphereGeometry(radius, 18, 12).translate(x, y, z)))
}

/** Straight rods between pairs of points, merged into one geometry. */
export function rods(segments: [Vector3, Vector3][], radius: number): BufferGeometry {
  return mergeParts(segments.map(([a, b]) => new TubeGeometry(new LineCurve3(a, b), 1, radius, 6)))
}

/** Points on a circle in a plane parallel to the cut face. Angles are in degrees. */
export function ringPoints(radius: number, angles: number[], z = 0.03): Vector3[] {
  return angles.map((degrees) => {
    const angle = (degrees * Math.PI) / 180
    return new Vector3(radius * Math.cos(angle), radius * Math.sin(angle), z)
  })
}

/** Random points inside the back half of a ball, kept clear of the cut face. */
export function pointsInBowl(rng: Rng, count: number, radius: number): Vector3[] {
  return Array.from({ length: count }, () => {
    const r = radius * Math.cbrt(rng())
    const y = rng() * 2 - 1
    const ring = Math.sqrt(1 - y * y)
    const angle = Math.PI * (1 + rng())
    return new Vector3(r * ring * Math.cos(angle), r * y, Math.min(-0.05, r * ring * Math.sin(angle)))
  })
}

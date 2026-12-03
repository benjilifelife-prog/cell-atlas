import { Vector3 } from 'three'

/**
 * The nucleus and nucleolus stay in place and are already open: the cutaway window leaves
 * each with two flat faces, one in the z = 0 plane and one in the x = 0 plane. This maps a
 * point (u, v) of a unit disc onto them: u > 0 lands on the first face, u < 0 on the
 * second, and v is height. `lift` raises the point off the face.
 */
export function onCutFaces(centre: Vector3, radius: number, u: number, v: number, lift: number): Vector3 {
  const local = u >= 0 ? new Vector3(u * radius, v * radius, lift) : new Vector3(lift, v * radius, -u * radius)
  return local.add(centre)
}

/** Direction from which both cut faces are in view. */
export const CUT_FACE_VIEW: [number, number, number] = [1, 0.45, 1]

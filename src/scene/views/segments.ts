import { type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'

const Y_AXIS = new Vector3(0, 1, 0)
const matrix = new Matrix4()
const quaternion = new Quaternion()
const direction = new Vector3()
const scale = new Vector3()

/**
 * Places instance `index` of a mesh whose geometry is a unit rod running from the origin
 * along +y, so that it spans from `a` to `b`.
 */
export function setSegment(mesh: InstancedMesh, index: number, a: Vector3, b: Vector3) {
  direction.subVectors(b, a)
  const length = direction.length()
  quaternion.setFromUnitVectors(Y_AXIS, length > 1e-6 ? direction.divideScalar(length) : Y_AXIS)
  mesh.setMatrixAt(index, matrix.compose(a, quaternion, scale.set(1, length, 1)))
}

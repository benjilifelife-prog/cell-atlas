import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Triangulated grid over a surface given as a function of (u, v) in [0, 1]. */
export function parametricSurface(
  uSegments: number,
  vSegments: number,
  pointAt: (u: number, v: number, target: Vector3) => void,
): BufferGeometry {
  const stride = uSegments + 1
  const positions = new Float32Array(stride * (vSegments + 1) * 3)
  const point = new Vector3()
  for (let j = 0; j <= vSegments; j++) {
    for (let i = 0; i <= uSegments; i++) {
      pointAt(i / uSegments, j / vSegments, point)
      point.toArray(positions, (j * stride + i) * 3)
    }
  }

  const indices: number[] = []
  for (let j = 0; j < vSegments; j++) {
    for (let i = 0; i < uSegments; i++) {
      const a = j * stride + i
      const b = a + 1
      const c = a + stride
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

/** Merge parts into one geometry so an organelle is a single mesh and draw call. */
export function mergeParts(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts)
  if (!merged) throw new Error('mergeParts: geometries have incompatible attributes')
  parts.forEach((part) => part.dispose())
  return merged
}

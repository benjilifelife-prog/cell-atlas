import { useLayoutEffect, useRef } from 'react'
import { type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { NUCLEUS } from '../cellLayout'
import { inCutaway } from '../geometry/cellShape'
import { detailPalette } from '../palette'
import { OrganelleMaterial } from './OrganelleMaterial'

const PORE_SITES = 180
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

// Evenly spread directions (Fibonacci sphere), minus those the cutaway removes.
const poreDirections = Array.from({ length: PORE_SITES }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / PORE_SITES
  const r = Math.sqrt(1 - y * y)
  return new Vector3(r * Math.cos(i * GOLDEN_ANGLE), y, r * Math.sin(i * GOLDEN_ANGLE))
}).filter((direction) => !inCutaway(direction))

/** Nuclear pore complexes, drawn as small rings set into the envelope. */
export function NuclearPores() {
  const mesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!mesh.current) return
    const matrix = new Matrix4()
    const facing = new Quaternion()
    const torusAxis = new Vector3(0, 0, 1)
    const scale = new Vector3(1, 1, 1)
    poreDirections.forEach((direction, i) => {
      facing.setFromUnitVectors(torusAxis, direction)
      matrix.compose(direction.clone().multiplyScalar(NUCLEUS.radius), facing, scale)
      mesh.current!.setMatrixAt(i, matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, poreDirections.length]}>
      <torusGeometry args={[0.1, 0.035, 6, 12]} />
      <OrganelleMaterial color={detailPalette.nuclearPore} />
    </instancedMesh>
  )
}

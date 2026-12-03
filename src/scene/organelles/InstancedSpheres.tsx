import { useLayoutEffect, useRef } from 'react'
import { type InstancedMesh, Matrix4, type Vector3 } from 'three'
import { OrganelleMaterial } from './OrganelleMaterial'

interface InstancedSpheresProps {
  points: Vector3[]
  radius: number
  color: string
}

/** Many small identical spheres (ribosomes, granules) in a single draw call. */
export function InstancedSpheres({ points, radius, color }: InstancedSpheresProps) {
  const mesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!mesh.current) return
    const matrix = new Matrix4()
    points.forEach((point, i) => {
      matrix.makeTranslation(point.x, point.y, point.z)
      mesh.current!.setMatrixAt(i, matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [points])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, points.length]}>
      <icosahedronGeometry args={[radius, 1]} />
      <OrganelleMaterial color={color} />
    </instancedMesh>
  )
}

import { type ReactNode, useLayoutEffect, useRef } from 'react'
import type { InstancedMesh, Matrix4 } from 'three'

interface InstancesProps {
  matrices: Matrix4[]
  /** The geometry and material shared by every instance. */
  children: ReactNode
}

/** Many copies of one shape in a single draw call, one per matrix. */
export function Instances({ matrices, children }: InstancesProps) {
  const mesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!mesh.current) return
    matrices.forEach((matrix, i) => mesh.current!.setMatrixAt(i, matrix))
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [matrices])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, matrices.length]}>
      {children}
    </instancedMesh>
  )
}

import { type ReactNode, useLayoutEffect, useRef } from 'react'
import type { InstancedMesh, Matrix4 } from 'three'

interface InstancesProps {
  matrices: Matrix4[]
  /** The geometry and material shared by every instance. */
  children: ReactNode
  /**
   * Leave the instances out altogether, rather than drawing them as ghosts, while their
   * organelle is faded. For swarms of small things: thousands of overlapping see-through
   * particles are slow to draw and add nothing but noise behind a focused organelle.
   */
  hideWhenFaded?: boolean
  /** Names this part of its organelle, for stains that light up one part only. */
  part?: string
}

/** Many copies of one shape in a single draw call, one per matrix. */
export function Instances({ matrices, children, hideWhenFaded = false, part }: InstancesProps) {
  const mesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!mesh.current) return
    matrices.forEach((matrix, i) => mesh.current!.setMatrixAt(i, matrix))
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [matrices])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, matrices.length]} userData={{ hideWhenFaded, part }}>
      {children}
    </instancedMesh>
  )
}

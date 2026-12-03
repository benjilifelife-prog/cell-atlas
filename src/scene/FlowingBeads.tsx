import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { motionTime } from './motion'
import { OrganelleMaterial } from './organelles/OrganelleMaterial'

interface FlowingBeadsProps {
  count: number
  radius: number
  color: string
  /** Position along the route for t from 0 (start) to 1 (end). */
  pathAt: (t: number, target: Vector3) => Vector3
  /** Trips along the route per second. */
  speed?: number
}

const matrix = new Matrix4()
const position = new Vector3()
const scale = new Vector3()
const NO_ROTATION = new Quaternion()

/**
 * A stream of beads moving along a route, evenly spaced: ions through a channel, a
 * protein chain through a tunnel. Each bead shrinks to nothing at the two ends, so the
 * stream has no visible start or stop.
 */
export function FlowingBeads({ count, radius, color, pathAt, speed = 0.1 }: FlowingBeadsProps) {
  const mesh = useRef<InstancedMesh>(null)

  useFrame(() => {
    if (!mesh.current) return
    for (let i = 0; i < count; i++) {
      const t = (i / count + motionTime.value * speed) % 1
      const size = Math.min(1, t * 6, (1 - t) * 6)
      matrix.compose(pathAt(t, position), NO_ROTATION, scale.setScalar(size))
      mesh.current.setMatrixAt(i, matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <icosahedronGeometry args={[radius, 1]} />
      <OrganelleMaterial color={color} />
    </instancedMesh>
  )
}

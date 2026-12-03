import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type CatmullRomCurve3, type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { mulberry32, randomRange } from '../geometry/seededRandom'
import { motionTime } from '../motion'
import { palette } from '../palette'
import { OrganelleMaterial } from './OrganelleMaterial'

const VESICLE_COUNT = 22
const VESICLE_RADIUS = 0.13
// Vesicles ride just off the microtubule rather than through it.
const RIDE_OFFSET = new Vector3(0, VESICLE_RADIUS + 0.04, 0)
const NO_ROTATION = new Quaternion()

const matrix = new Matrix4()
const position = new Vector3()
const scale = new Vector3()

/**
 * Vesicles carried along the microtubules by motor proteins: most outward from the
 * centrosome toward the cell surface (as kinesins carry them), some inward (as dynein does).
 */
export function MicrotubuleTraffic({ paths }: { paths: CatmullRomCurve3[] }) {
  const mesh = useRef<InstancedMesh>(null)
  const trips = useMemo(() => {
    const rng = mulberry32(109)
    return Array.from({ length: VESICLE_COUNT }, (_, i) => ({
      path: paths[i % paths.length],
      start: rng(),
      // Trips along the whole microtubule per second.
      speed: randomRange(rng, 0.018, 0.03),
      inward: i % 4 === 0,
    }))
  }, [paths])

  useFrame(() => {
    if (!mesh.current) return
    trips.forEach(({ path, start, speed, inward }, i) => {
      const travelled = (start + motionTime.value * speed) % 1
      const t = inward ? 1 - travelled : travelled
      // Shrink to nothing at the two ends, so vesicles do not pop in and out.
      const size = Math.min(1, travelled * 10, (1 - travelled) * 10)
      path.getPointAt(t, position).add(RIDE_OFFSET)
      mesh.current!.setMatrixAt(i, matrix.compose(position, NO_ROTATION, scale.setScalar(size)))
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, VESICLE_COUNT]} frustumCulled={false}>
      <icosahedronGeometry args={[VESICLE_RADIUS, 2]} />
      <OrganelleMaterial color={palette.vesicle} />
    </instancedMesh>
  )
}

import type { CameraControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { type Group, Matrix4, Quaternion, Vector3 } from 'three'
import type { Body } from '../cellLayout'
import { mitochondrionInterior } from '../geometry/mitochondrion'
import { ReactionNodes } from '../reactions/ReactionNodes'
import { MitochondrionModel } from './MitochondrionModel'
import { placeReactions } from './placeReactions'

const WORLD_UP = new Vector3(0, 1, 0)
// How far the cut face is tipped back from facing the camera squarely, in radians.
const TILT = 0.42
const TURN_SPEED = 5

/**
 * Orientation that presents the opened mitochondrion to a camera looking along
 * `toCamera`: long axis across the screen, cut face toward the viewer and tipped back a
 * little so the cristae read as shelves.
 */
function presentTo(toCamera: Vector3): Quaternion {
  const right = new Vector3().crossVectors(WORLD_UP, toCamera)
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
  right.normalize()
  const up = new Vector3().crossVectors(toCamera, right)
  const facing = toCamera.clone().multiplyScalar(Math.cos(TILT)).addScaledVector(up, Math.sin(TILT))
  // Model axes: y is the long axis, z is the normal of the cut face.
  const across = new Vector3().crossVectors(right, facing)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, right, facing))
}

/**
 * The focused mitochondrion, opened up. It starts in the orientation the closed organelle
 * had in the cell and turns to face the camera, with a marker for each reaction that
 * happens inside.
 */
export function MitochondrionInterior({ body }: { body: Body }) {
  const group = useRef<Group>(null)
  const controls = useThree((state) => state.controls) as CameraControls | null
  const camera = useThree((state) => state.camera)
  const target = useRef(new Quaternion())

  const parts = mitochondrionInterior()
  // The model is stretched along its length to match this mitochondrion; markers are
  // positioned with the same stretch but drawn unscaled so they stay round.
  const placed = useMemo(
    () =>
      placeReactions('mitochondrion', parts.anchorSlots).map(({ reaction, position }) => ({
        reaction,
        position: position.clone().multiply(body.scale),
      })),
    [parts, body],
  )

  useLayoutEffect(() => {
    if (!group.current) return
    group.current.quaternion.copy(body.quaternion)
    // The fly-in keeps the current viewing direction, so that is where the camera will end up.
    const toCamera = controls
      ? controls.getPosition(new Vector3()).sub(controls.getTarget(new Vector3()))
      : camera.position.clone().sub(body.position)
    target.current.copy(presentTo(toCamera.normalize()))
  }, [body, controls, camera])

  useFrame((_, delta) => {
    group.current?.quaternion.slerp(target.current, 1 - Math.exp(-TURN_SPEED * delta))
  })

  return (
    <group ref={group} position={body.position}>
      <group scale={body.scale}>
        <MitochondrionModel parts={parts} />
      </group>
      <ReactionNodes placed={placed} />
    </group>
  )
}

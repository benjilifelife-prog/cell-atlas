import type { CameraControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react'
import { type Group, Matrix4, Quaternion, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { ReactionNodes } from '../reactions/ReactionNodes'
import { markerRadius, placeReactions, type Slots } from './placeReactions'
import { SlotMarkers } from './SlotMarkers'

const WORLD_UP = new Vector3(0, 1, 0)
const TURN_SPEED = 5
const GROW_SPEED = 7
// A unit-sized model is drawn at this fraction of the radius the camera frames.
const MODEL_FILL = 0.6

interface InteriorStageProps {
  focus: FocusTarget
  /** Reaction slots per sub-compartment, in the model's frame. */
  slots: Slots
  /** Scale from the model's frame to the scene. Defaults to fitting a unit model to the view. */
  scale?: Vector3
  /** Orientation to start in before turning to face the camera, for a body lifted out of the cell. */
  from?: Quaternion
  /** The model's long axis is y; lay it across the screen instead of standing it up. */
  lengthwise?: boolean
  /** How far the cut face is tipped back from facing the camera squarely, in radians. */
  tilt?: number
  children: ReactNode
}

/**
 * Orientation that presents a cut-open model to a camera looking along `toCamera`: the
 * cut face (the model's z axis) toward the viewer, tipped back a little so it has depth.
 */
function presentTo(toCamera: Vector3, tilt: number, lengthwise: boolean): Quaternion {
  const right = new Vector3().crossVectors(WORLD_UP, toCamera)
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
  right.normalize()
  const up = new Vector3().crossVectors(toCamera, right)
  const facing = toCamera.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt))
  const tippedUp = new Vector3().crossVectors(facing, right)
  const basis = lengthwise
    ? new Matrix4().makeBasis(tippedUp.negate(), right, facing)
    : new Matrix4().makeBasis(right, tippedUp, facing)
  return new Quaternion().setFromRotationMatrix(basis)
}

/**
 * Shows an organelle's interior model where the organelle is, turned to face the camera,
 * with a marker for each reaction that happens inside.
 */
export function InteriorStage({ focus, slots, scale, from, lengthwise = false, tilt = 0.3, children }: InteriorStageProps) {
  const group = useRef<Group>(null)
  const controls = useThree((state) => state.controls) as CameraControls | null
  const camera = useThree((state) => state.camera)
  const target = useRef(new Quaternion())
  const grown = useRef(from ? 1 : 0.5)

  const modelScale = useMemo(
    () => scale ?? new Vector3().setScalar(focus.radius * MODEL_FILL),
    [scale, focus.radius],
  )
  // Markers are positioned with the model's scale but drawn unscaled so they stay round.
  const toScene = (slot: Vector3) => slot.multiply(modelScale)
  const placed = useMemo(() => placeReactions(focus.organelleId, slots, toScene), [focus.organelleId, slots, modelScale])
  const radius = markerRadius(focus.radius)

  useLayoutEffect(() => {
    if (!group.current) return
    const centre = new Vector3(...focus.center)
    // The fly-in keeps the current viewing direction, so that is where the camera will end up.
    const toCamera = controls
      ? controls.getPosition(new Vector3()).sub(controls.getTarget(new Vector3()))
      : camera.position.clone().sub(centre)
    target.current.copy(presentTo(toCamera.normalize(), tilt, lengthwise))
    group.current.quaternion.copy(from ?? target.current)
  }, [focus, from, controls, camera, tilt, lengthwise])

  useFrame((_, delta) => {
    if (!group.current) return
    group.current.quaternion.slerp(target.current, 1 - Math.exp(-TURN_SPEED * delta))
    grown.current += (1 - grown.current) * (1 - Math.exp(-GROW_SPEED * delta))
    group.current.scale.setScalar(grown.current)
  })

  return (
    <group ref={group} position={focus.center}>
      <group scale={modelScale}>{children}</group>
      <ReactionNodes placed={placed} radius={radius} />
      <SlotMarkers slots={slots} radius={radius} toScene={toScene} />
    </group>
  )
}

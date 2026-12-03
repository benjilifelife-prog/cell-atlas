import type { CameraControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Mesh, PerspectiveCamera, Vector3 } from 'three'
import { viewData } from '../../data/views'
import { useViewStore } from '../../state/useViewStore'
import { HOME_CAMERA } from '../cellLayout'
import { microtubuleRoutes } from '../microtubuleRoutes'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'

/** Scene units per micrometre in the overview (the cell is 25 µm across and 18 units wide). */
const UNITS_PER_MICROMETRE = 0.72
const SPEED = viewData.ride.speedMicrometresPerSecond * UNITS_PER_MICROMETRE
// The viewer rides where the cargo would be: just above the microtubule and behind the motor.
const EYE_HEIGHT = 0.2
const EYE_BEHIND = 0.42
const RIDE_FOV = 68
// The motor's heads, drawn far larger than life so they can be seen, and their stride.
const HEAD_RADIUS = 0.045
const STRIDE = 0.13
const TRACK_RADIUS = 0.028
const WORLD_UP = new Vector3(0, 1, 0)

/** What the ride has covered so far, for the panel. Written every frame. */
export const rideReadout = { micrometres: 0, total: 0, arrived: false }

/**
 * First-person ride along a microtubule, from the centrosome to the cell cortex, at the
 * real speed of kinesin-1. Takes over the camera while mounted and hands it back after.
 */
export function KinesinRide() {
  const camera = useThree((state) => state.camera)
  const controls = useThree((state) => state.controls) as CameraControls | null
  const front = useRef<Mesh>(null)
  const rear = useRef<Mesh>(null)
  // The longest route gives the longest ride.
  const route = useMemo(() => microtubuleRoutes.reduce((best, path) => (path.getLength() > best.getLength() ? path : best)), [])
  const length = useMemo(() => route.getLength(), [route])
  const travelled = useRef(0)
  const scratch = useMemo(
    () => ({ point: new Vector3(), tangent: new Vector3(), up: new Vector3(), side: new Vector3(), target: new Vector3() }),
    [],
  )

  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    const before = { fov: camera.fov, near: camera.near }
    camera.fov = RIDE_FOV
    camera.near = 0.02
    camera.updateProjectionMatrix()
    if (controls) controls.enabled = false
    rideReadout.arrived = false
    rideReadout.total = length / UNITS_PER_MICROMETRE
    return () => {
      camera.fov = before.fov
      camera.near = before.near
      camera.up.copy(WORLD_UP)
      camera.updateProjectionMatrix()
      if (!controls) return
      // Hand the camera back where it is, then fly home.
      controls.enabled = true
      const ahead = camera.getWorldDirection(new Vector3()).add(camera.position)
      void controls.setLookAt(camera.position.x, camera.position.y, camera.position.z, ahead.x, ahead.y, ahead.z, false)
      void controls.setLookAt(...HOME_CAMERA, 0, 0, 0, true)
    }
  }, [camera, controls, length])

  // Frame of reference at a distance along the route: where the track is, which way it runs, and "up".
  const frameAt = (distance: number) => {
    const t = Math.min(1, Math.max(0, distance / length))
    route.getPointAt(t, scratch.point)
    route.getTangentAt(t, scratch.tangent)
    scratch.side.crossVectors(scratch.tangent, WORLD_UP).normalize()
    scratch.up.crossVectors(scratch.side, scratch.tangent).normalize()
  }

  useFrame((_, delta) => {
    // The last stretch is left for the view to arrive at, rather than the eye.
    const end = length - 0.9
    travelled.current = Math.min(end, travelled.current + SPEED * Math.min(delta, 0.1))
    rideReadout.micrometres = travelled.current / UNITS_PER_MICROMETRE
    rideReadout.arrived = travelled.current >= end

    // Heads walk hand over hand ahead of the viewer: the rear one swings past the front one.
    const lead = travelled.current + 0.75
    const cycle = lead / STRIDE
    const whole = Math.floor(cycle)
    const swing = cycle - whole
    const smooth = swing * swing * (3 - 2 * swing)
    const feet = [
      { mesh: front.current, at: (whole + 1) * STRIDE, lift: 0, side: whole % 2 === 0 ? 1 : -1 },
      { mesh: rear.current, at: (whole + 2 * smooth) * STRIDE, lift: Math.sin(smooth * Math.PI) * 0.07, side: whole % 2 === 0 ? -1 : 1 },
    ]
    for (const foot of feet) {
      if (!foot.mesh) continue
      frameAt(foot.at)
      foot.mesh.position
        .copy(scratch.point)
        .addScaledVector(scratch.up, TRACK_RADIUS + HEAD_RADIUS * 0.8 + foot.lift)
        .addScaledVector(scratch.side, foot.side * 0.022)
    }

    frameAt(travelled.current + 1.6)
    scratch.target.copy(scratch.point)
    frameAt(travelled.current)
    camera.position.copy(scratch.point).addScaledVector(scratch.up, EYE_HEIGHT).addScaledVector(scratch.tangent, -EYE_BEHIND)
    camera.up.copy(scratch.up)
    camera.lookAt(scratch.target)
  })

  return (
    <>
      {[front, rear].map((head, i) => (
        <mesh key={i} ref={head}>
          <icosahedronGeometry args={[HEAD_RADIUS, 2]} />
          <OrganelleMaterial color="#ffd84d" />
        </mesh>
      ))}
    </>
  )
}

/** Stops the ride with Escape or when the view changes. */
export const endRide = () => useViewStore.getState().setRiding(false)

import { CameraControls } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { useAtlasStore } from '../state/useAtlasStore'
import { HOME_CAMERA } from './cellLayout'
import { interiors } from './interiors/registry'

// Camera distance as a multiple of the focused radius; ~2.9 just fits a sphere at this FOV.
const FIT_DISTANCE = 3.4

/** Orbit/zoom controls, plus the animated fly-in whenever the focused organelle changes. */
export function CameraRig() {
  const controls = useRef<CameraControls>(null)
  const focus = useAtlasStore((state) => state.focus)

  useEffect(() => {
    const rig = controls.current
    if (!rig) return
    if (!focus) {
      void rig.setLookAt(...HOME_CAMERA, 0, 0, 0, true)
      return
    }
    // Approach along the current viewing direction so the organelle stays where it was
    // clicked, unless its interior has to be seen from a particular side.
    const center = new Vector3(...focus.center)
    const view = interiors[focus.organelleId]?.view
    const direction = view ? new Vector3(...view) : rig.getPosition(new Vector3()).sub(rig.getTarget(new Vector3()))
    const eye = direction.setLength(focus.radius * FIT_DISTANCE).add(center)
    void rig.setLookAt(eye.x, eye.y, eye.z, center.x, center.y, center.z, true)
  }, [focus])

  return <CameraControls ref={controls} makeDefault minDistance={1} maxDistance={70} smoothTime={0.45} />
}

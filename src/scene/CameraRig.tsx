import { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { useAtlasStore } from '../state/useAtlasStore'
import { HOME_CAMERA } from './cellLayout'
import { interiors } from './interiors/registry'

// Camera distance as a multiple of the focused radius; ~2.9 just fits a sphere at this FOV.
const FIT_DISTANCE = 3.4
const HOME_DISTANCE = new Vector3(...HOME_CAMERA).length()
// Width the side panels take from each edge of the view when open (px).
const SIDEBAR_WIDTH = 372
const REACTION_PANEL_WIDTH = 432

/** Orbit/zoom controls, plus the animated fly-in whenever the focused organelle changes. */
export function CameraRig() {
  const controls = useRef<CameraControls>(null)
  const focus = useAtlasStore((state) => state.focus)
  const sidebarOpen = useAtlasStore((state) => state.sidebarOpen)
  const panelOpen = useAtlasStore((state) => state.selectedReactionId !== null)
  const height = useThree((state) => state.size.height)
  const fov = useThree((state) => ('fov' in state.camera ? state.camera.fov : 40))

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

  // Keep the subject centred in the part of the view the panels leave free.
  useEffect(() => {
    const rig = controls.current
    if (!rig) return
    const shift = ((sidebarOpen ? SIDEBAR_WIDTH : 0) - (panelOpen ? REACTION_PANEL_WIDTH : 0)) / 2
    const distance = focus ? focus.radius * FIT_DISTANCE : HOME_DISTANCE
    const unitsPerPixel = (2 * distance * Math.tan(MathUtils.degToRad(fov) / 2)) / height
    // Moving the focal point left on screen moves the subject right.
    void rig.setFocalOffset(-shift * unitsPerPixel, 0, 0, true)
  }, [focus, sidebarOpen, panelOpen, height, fov])

  return <CameraControls ref={controls} makeDefault minDistance={1} maxDistance={70} smoothTime={0.45} />
}

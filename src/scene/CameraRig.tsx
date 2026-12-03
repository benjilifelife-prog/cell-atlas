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
// A bottom panel never squeezes the subject into less than this fraction of the view's height.
const MIN_FREE_HEIGHT = 0.35

/** Orbit/zoom controls, plus the animated fly-in whenever the focused organelle changes. */
export function CameraRig() {
  const controls = useRef<CameraControls>(null)
  const focus = useAtlasStore((state) => state.focus)
  const sidebarOpen = useAtlasStore((state) => state.sidebarOpen)
  const panelOpen = useAtlasStore((state) => state.selectedReactionId !== null)
  const bottomInset = useAtlasStore((state) => state.bottomInset)
  const height = useThree((state) => state.size.height)
  const fov = useThree((state) => ('fov' in state.camera ? state.camera.fov : 40))
  // The fraction of the view's height left free above a bottom panel; the camera backs
  // off by the same factor so the subject still fits.
  const free = Math.max(MIN_FREE_HEIGHT, 1 - bottomInset / height)
  const fitDistance = FIT_DISTANCE / free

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
    const eye = direction.setLength(focus.radius * fitDistance).add(center)
    void rig.setLookAt(eye.x, eye.y, eye.z, center.x, center.y, center.z, true)
    // Only a change of subject starts a fly-in; a change of panel height is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  // A bottom panel opening or changing height moves the camera in or out without turning it.
  useEffect(() => {
    if (focus) void controls.current?.dollyTo(focus.radius * fitDistance, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitDistance])

  // Keep the subject centred in the part of the view the panels leave free.
  useEffect(() => {
    const rig = controls.current
    if (!rig) return
    const shift = ((sidebarOpen ? SIDEBAR_WIDTH : 0) - (panelOpen ? REACTION_PANEL_WIDTH : 0)) / 2
    const distance = focus ? focus.radius * fitDistance : HOME_DISTANCE
    const unitsPerPixel = (2 * distance * Math.tan(MathUtils.degToRad(fov) / 2)) / height
    const lift = (focus ? Math.min(bottomInset, height * (1 - MIN_FREE_HEIGHT)) : 0) / 2
    // Moving the focal point left on screen moves the subject right; the vertical offset
    // is measured downward, so a positive one moves the subject up.
    void rig.setFocalOffset(-shift * unitsPerPixel, lift * unitsPerPixel, 0, true)
  }, [focus, sidebarOpen, panelOpen, height, fov, bottomInset, fitDistance])

  return <CameraControls ref={controls} makeDefault minDistance={1} maxDistance={70} smoothTime={0.45} />
}

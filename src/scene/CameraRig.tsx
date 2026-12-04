import { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import type { ViewId } from '../data/views'
import { useAtlasStore, type Vec3 } from '../state/useAtlasStore'
import { useReviewStore } from '../state/useReviewStore'
import { useViewStore } from '../state/useViewStore'
import { CAMERA_FOV, HOME_CAMERA } from './cellLayout'
import { interiors } from './interiors/registry'

// Camera distance as a multiple of the focused radius; ~2.9 just fits a sphere at this FOV.
const FIT_DISTANCE = 3.4
const HOME_DISTANCE = new Vector3(...HOME_CAMERA).length()
// Width the side panels take from each edge of the view when open (px).
const SIDEBAR_WIDTH = 372
const REACTION_PANEL_WIDTH = 432
// The review screen stands where the sidebar does, and is wider.
const REVIEW_WIDTH = 572
// Where the camera starts in each of the views that replace the cell.
const VIEW_CAMERA: Record<Exclude<ViewId, 'cell'>, Vec3> = {
  em: [17, 15, 25],
  cycle: [0, 24, 19],
  chromatin: [0, 5, 32.6],
  mitosis: [0, 7, 30],
  lobule: [0, 41, 24],
  scales: [15, 11, 27.3],
}
// Views in which the wheel zooms the world itself, so the camera keeps its distance.
const WORLD_ZOOM: ViewId[] = ['scales', 'chromatin']
// A bottom panel never squeezes the subject into less than this fraction of the view's height.
const MIN_FREE_HEIGHT = 0.35

/** Orbit/zoom controls, plus the animated fly-in whenever the focused organelle changes. */
export function CameraRig() {
  const controls = useRef<CameraControls>(null)
  const focus = useAtlasStore((state) => state.focus)
  const sidebarOpen = useAtlasStore((state) => state.sidebarOpen)
  const panelOpen = useAtlasStore((state) => state.selectedReactionId !== null)
  const bottomInset = useAtlasStore((state) => state.bottomInset)
  const view = useViewStore((state) => state.view)
  const reviewing = useReviewStore((state) => state.open)
  const height = useThree((state) => state.size.height)
  // The fraction of the view's height left free above a bottom panel; the camera backs
  // off by the same factor so the subject still fits.
  const free = Math.max(MIN_FREE_HEIGHT, 1 - bottomInset / height)
  const fitDistance = FIT_DISTANCE / free

  useEffect(() => {
    const rig = controls.current
    if (!rig) return
    if (view !== 'cell') {
      void rig.setLookAt(...VIEW_CAMERA[view], 0, 0, 0, false)
      return
    }
    if (!focus) {
      void rig.setLookAt(...HOME_CAMERA, 0, 0, 0, true)
      return
    }
    // Approach along the current viewing direction so the organelle stays where it was
    // clicked, unless its interior has to be seen from a particular side.
    const center = new Vector3(...focus.center)
    const side = interiors[focus.organelleId]?.view
    const direction = side ? new Vector3(...side) : rig.getPosition(new Vector3()).sub(rig.getTarget(new Vector3()))
    const eye = direction.setLength(focus.radius * fitDistance).add(center)
    void rig.setLookAt(eye.x, eye.y, eye.z, center.x, center.y, center.z, true)
    // Only a change of subject starts a fly-in; a change of panel height is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, view])

  // A bottom panel opening or changing height moves the camera in or out without turning it.
  useEffect(() => {
    if (view !== 'cell') void controls.current?.dollyTo(new Vector3(...VIEW_CAMERA[view]).length() / free, true)
    else if (focus) void controls.current?.dollyTo(focus.radius * fitDistance, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitDistance, view])

  // Keep the subject centred in the part of the view the panels leave free.
  useEffect(() => {
    const rig = controls.current
    if (!rig) return
    // The other views each have one panel, where the sidebar would be.
    const shift = view === 'cell' ? ((reviewing ? REVIEW_WIDTH : sidebarOpen ? SIDEBAR_WIDTH : 0) - (panelOpen ? REACTION_PANEL_WIDTH : 0)) / 2 : SIDEBAR_WIDTH / 2
    const distance = view !== 'cell' ? new Vector3(...VIEW_CAMERA[view]).length() / free : focus ? focus.radius * fitDistance : HOME_DISTANCE
    const unitsPerPixel = (2 * distance * Math.tan(MathUtils.degToRad(CAMERA_FOV) / 2)) / height
    const lift = (focus || view !== 'cell' ? Math.min(bottomInset, height * (1 - MIN_FREE_HEIGHT)) : 0) / 2
    // Moving the focal point left on screen moves the subject right; the vertical offset
    // is measured downward, so a positive one moves the subject up.
    void rig.setFocalOffset(-shift * unitsPerPixel, lift * unitsPerPixel, 0, true)
  }, [focus, view, sidebarOpen, reviewing, panelOpen, height, bottomInset, fitDistance, free])

  const pinned = view !== 'cell' && WORLD_ZOOM.includes(view) ? new Vector3(...VIEW_CAMERA[view]).length() : undefined
  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={pinned ?? 1}
      maxDistance={pinned ?? (view === 'cell' ? 70 : 110)}
      smoothTime={0.45}
    />
  )
}

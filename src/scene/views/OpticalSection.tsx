import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Plane, Vector3 } from 'three'
import { useViewStore } from '../../state/useViewStore'

// How far the plane of focus can travel either side of the cell's centre, and half the
// thickness of the slice that is in focus, in scene units (the cell is 18 across).
const TRAVEL = 8.5
const HALF_THICKNESS = 0.55

/**
 * A confocal microscope's optical section: only a thin slice of the cell, at right angles
 * to the line of sight, is drawn. Everything nearer or farther is cut away, which is how
 * a confocal image stays sharp where a widefield image is a blur of every depth at once.
 */
export function OpticalSection() {
  const gl = useThree((state) => state.gl)
  const planes = useMemo(() => [new Plane(), new Plane()], [])
  const forward = useMemo(() => new Vector3(), [])

  useEffect(() => {
    gl.clippingPlanes = planes
    return () => {
      gl.clippingPlanes = []
    }
  }, [gl, planes])

  useFrame(({ camera }) => {
    const section = useViewStore.getState().section ?? 0
    camera.getWorldDirection(forward)
    // Depth of the slice along the line of sight, measured from the centre of the cell.
    const depth = section * TRAVEL
    planes[0].normal.copy(forward)
    planes[0].constant = -(depth - HALF_THICKNESS)
    planes[1].normal.copy(forward).negate()
    planes[1].constant = depth + HALF_THICKNESS
  })

  return null
}

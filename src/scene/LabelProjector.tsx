import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector3 } from 'three'
import { labelAnchors } from './cellLayout'
import { anchorPosition, forEachPinned, organelleAnchorKey } from './screenAnchors'

// Organelle labels never move, so their points are published once.
for (const [organelleId, anchor] of Object.entries(labelAnchors)) {
  anchorPosition(organelleAnchorKey(organelleId)).set(...anchor.position)
}

/** Keeps every pinned overlay element on its point in the scene as the camera moves. */
export function LabelProjector() {
  const projected = useMemo(() => new Vector3(), [])

  useFrame(({ camera, size }) => {
    forEachPinned((position, element) => {
      projected.copy(position).project(camera)
      // z > 1 in clip space means the point is behind the camera.
      element.style.visibility = projected.z > 1 ? 'hidden' : 'visible'
      const x = (projected.x * 0.5 + 0.5) * size.width
      const y = (-projected.y * 0.5 + 0.5) * size.height
      element.style.transform = `translate(${x}px, ${y}px)`
    })
  })

  return null
}

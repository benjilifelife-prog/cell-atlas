import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { MathUtils, Vector3 } from 'three'
import { labelAnchors } from './cellLayout'
import { anchorPosition, forEachPinned, organelleAnchorKey } from './screenAnchors'

// Organelle labels never move, so their points are published once.
for (const [organelleId, anchor] of Object.entries(labelAnchors)) {
  anchorPosition(organelleAnchorKey(organelleId)).set(...anchor.position)
}

// How far in from each side an element held at the edge of the view is kept (px): clear
// of the side panels, plus half the element's own size, since it is centred on its point.
const EDGE = { left: 480, right: 540, top: 96, bottom: 96 }

/**
 * Keeps every pinned overlay element on its point in the scene as the camera moves.
 * An element marked data-pin="edge" is never hidden: when its point is off screen or
 * behind the camera, it waits at the edge of the view in that direction.
 */
export function LabelProjector() {
  const projected = useMemo(() => new Vector3(), [])

  useFrame(({ camera, size }) => {
    forEachPinned((position, element) => {
      projected.copy(position).project(camera)
      // z > 1 in clip space means the point is behind the camera.
      const behind = projected.z > 1
      let x = (projected.x * 0.5 + 0.5) * size.width
      let y = (-projected.y * 0.5 + 0.5) * size.height

      if (element.dataset.pin === 'edge') {
        if (behind) {
          // Behind the camera the projection is mirrored; push it far out the correct side.
          x = size.width / 2 - projected.x * size.width * 100
          y = size.height / 2 + projected.y * size.height * 100
        }
        const left = Math.min(EDGE.left, size.width / 2)
        const top = Math.min(EDGE.top, size.height / 2)
        x = MathUtils.clamp(x, left, Math.max(left, size.width - EDGE.right))
        y = MathUtils.clamp(y, top, Math.max(top, size.height - EDGE.bottom))
        element.style.visibility = 'visible'
      } else {
        element.style.visibility = behind ? 'hidden' : 'visible'
      }
      element.style.transform = `translate(${x}px, ${y}px)`
    })
  })

  return null
}

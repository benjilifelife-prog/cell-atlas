import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector3 } from 'three'
import { labelAnchors } from './cellLayout'

/**
 * Label elements currently mounted in the DOM overlay, by organelle id. The labels live
 * in the normal React tree (ui/OrganelleLabels); the canvas only positions them.
 */
export const labelElements = new Map<string, HTMLElement>()

/** Keeps each label pinned to its organelle's position on screen as the camera moves. */
export function LabelProjector() {
  const projected = useMemo(() => new Vector3(), [])

  useFrame(({ camera, size }) => {
    for (const [id, element] of labelElements) {
      const anchor = labelAnchors[id]
      if (!anchor) continue
      projected.set(...anchor.position).project(camera)
      // z > 1 in clip space means the anchor is behind the camera.
      element.style.visibility = projected.z > 1 ? 'hidden' : 'visible'
      const x = (projected.x * 0.5 + 0.5) * size.width
      const y = (-projected.y * 0.5 + 0.5) * size.height
      element.style.transform = `translate(${x}px, ${y}px)`
    }
  })

  return null
}

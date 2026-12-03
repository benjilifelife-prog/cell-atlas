import { Vector3 } from 'three'

// Bridge between the 3D scene and DOM overlays. The scene publishes world-space points
// under a key; an overlay element pins itself to a key; LabelProjector moves each pinned
// element to its point on screen every frame.

interface ScreenAnchor {
  position: Vector3
  element: HTMLElement | null
}

const anchors = new Map<string, ScreenAnchor>()

function anchorFor(key: string): ScreenAnchor {
  let anchor = anchors.get(key)
  if (!anchor) {
    anchor = { position: new Vector3(), element: null }
    anchors.set(key, anchor)
  }
  return anchor
}

/** Scene side: the world-space point for `key`. Mutate it to move whatever is pinned there. */
export function anchorPosition(key: string): Vector3 {
  return anchorFor(key).position
}

/** DOM side: a ref callback that pins the element to `key` for as long as it is mounted. */
export function pinTo(key: string) {
  return (element: HTMLElement | null) => {
    if (!element) return
    const anchor = anchorFor(key)
    anchor.element = element
    return () => {
      if (anchor.element === element) anchor.element = null
    }
  }
}

export function forEachPinned(visit: (position: Vector3, element: HTMLElement) => void) {
  for (const { position, element } of anchors.values()) {
    if (element) visit(position, element)
  }
}

export const organelleAnchorKey = (organelleId: string) => `organelle:${organelleId}`
export const reactionAnchorKey = (reactionId: string) => `reaction:${reactionId}`

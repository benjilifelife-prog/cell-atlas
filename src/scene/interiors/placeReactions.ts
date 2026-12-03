import type { Vector3 } from 'three'
import { reactionsIn } from '../../data/loader'
import type { Reaction } from '../../data/schema'

export type Slots = Record<string, Vector3[]>

export interface PlacedReaction {
  reaction: Reaction
  position: Vector3
}

// Marker size relative to the radius the camera frames, so markers look the same size on
// screen whether the organelle is a ribosome or the nucleus.
const MARKER_SIZE = 0.026

export function markerRadius(focusRadius: number): number {
  return focusRadius * MARKER_SIZE
}

/**
 * Gives every reaction located in an organelle a position in its interior. Each
 * sub-compartment offers a list of slots; its reactions, in pathway order, are spread
 * evenly along them. A reaction added to the data is placed without any code change.
 * `toScene` converts a slot from the model's frame to wherever the markers are drawn.
 */
export function placeReactions(
  organelleId: string,
  slots: Slots,
  toScene: (slot: Vector3) => Vector3 = (slot) => slot.clone(),
): PlacedReaction[] {
  const reactions = reactionsIn(organelleId).flatMap((group) => group.reactions)
  const bySubCompartment = Map.groupBy(reactions, (reaction) => reaction.subCompartment)

  return [...bySubCompartment].flatMap(([subCompartment, members]) => {
    let available = slots[subCompartment]
    if (!available?.length) {
      // Keep the atlas usable when data gets ahead of the scene: borrow another
      // sub-compartment's slots and say so, rather than failing to draw the organelle.
      console.warn(`The ${organelleId} interior has no slots for sub-compartment "${subCompartment}"; see the README.`)
      available = Object.values(slots).find((list) => list.length > 0) ?? []
      if (available.length === 0) return []
    }
    return members.map((reaction, i) => {
      const spread = members.length <= available.length ? Math.floor((i * available.length) / members.length) : i
      const slot = available[spread % available.length]
      // More reactions than slots: stack the extras in front of one another.
      const lap = Math.floor(spread / available.length)
      return { reaction, position: toScene(slot.clone().setZ(slot.z + lap * 0.08)) }
    })
  })
}

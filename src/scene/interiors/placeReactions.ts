import type { Vector3 } from 'three'
import { reactionsIn } from '../../data/loader'
import type { Reaction } from '../../data/schema'

export interface PlacedReaction {
  reaction: Reaction
  /** In the interior model's own frame. */
  position: Vector3
}

/**
 * Gives every reaction located in an organelle a position inside its interior model.
 * Each sub-compartment offers a list of slots; its reactions, in pathway order, are
 * spread evenly along them. A reaction added to the data is placed without any code change.
 */
export function placeReactions(organelleId: string, slots: Record<string, Vector3[]>): PlacedReaction[] {
  const reactions = reactionsIn(organelleId).flatMap((group) => group.reactions)
  const bySubCompartment = Map.groupBy(reactions, (reaction) => reaction.subCompartment)

  return [...bySubCompartment].flatMap(([subCompartment, members]) => {
    const available = slots[subCompartment]
    if (!available?.length) {
      throw new Error(`The ${organelleId} interior has no slots for sub-compartment "${subCompartment}"`)
    }
    return members.map((reaction, i) => {
      const slot = available[Math.floor((i * available.length) / members.length) % available.length]
      // More reactions than slots: stack the extras in front of one another.
      const lap = Math.floor(i / available.length)
      return { reaction, position: slot.clone().setZ(slot.z + lap * 0.04) }
    })
  })
}

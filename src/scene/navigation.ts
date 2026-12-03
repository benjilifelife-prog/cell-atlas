import { atlas } from '../data/loader'
import { useAtlasStore } from '../state/useAtlasStore'
import { labelAnchors } from './cellLayout'

// Moving around the atlas by name rather than by clicking in the scene: from a search
// result, a pathway step or a link to another compartment.

/** Fly to an organelle. If one of its copies is already focused, stay with that copy. */
export function goToOrganelle(organelleId: string) {
  const { focus, focusOn } = useAtlasStore.getState()
  if (focus?.organelleId === organelleId) return
  const anchor = labelAnchors[organelleId]
  if (anchor) focusOn(anchor.focus)
}

/** Fly to wherever a reaction happens and open its panel. */
export function goToReaction(reactionId: string) {
  const reaction = atlas.reactionById.get(reactionId)
  if (!reaction) return
  const { focus, showReaction } = useAtlasStore.getState()
  const target = focus?.organelleId === reaction.organelle ? focus : labelAnchors[reaction.organelle]?.focus
  if (target) showReaction(target, reactionId)
}

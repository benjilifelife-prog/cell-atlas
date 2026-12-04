import { atlas } from '../data/loader'
import { structureIndex } from '../data/structures'
import type { Stop } from '../data/study'
import { useLabStore } from '../labs/useLabStore'
import { type FocusTarget, useAtlasStore } from '../state/useAtlasStore'
import { useQuizStore } from '../state/useQuizStore'
import { zoomToLevel } from '../state/useChromatinStore'
import { isSightseeing, useViewStore } from '../state/useViewStore'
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

/** Go to a stop of a journey or of a cascade: a reaction, or an organelle as a whole. */
export function visitStop(stop: Stop) {
  if (stop.reactionId) return goToReaction(stop.reactionId)
  const { focus, focusOn, selectReaction } = useAtlasStore.getState()
  if (focus?.organelleId === stop.organelle) return selectReaction(null)
  const anchor = stop.organelle ? labelAnchors[stop.organelle] : undefined
  if (anchor) focusOn(anchor.focus)
}

/** A click on an organelle, in the scene or on its label: fly in, unless a quiz is asking where something happens. */
export function pickOrganelle(target: FocusTarget) {
  // On the kinesin ride and under the microscope the cell is only looked at.
  if (isSightseeing()) return
  if (useQuizStore.getState().takeLocationAnswer(target.organelleId)) return
  useAtlasStore.getState().focusOn(target)
}

/** Show one of the experimentally determined structures, wherever the atlas keeps it. */
export function goToStructure(structureId: string) {
  const entry = structureIndex.structures.find((candidate) => candidate.id === structureId)
  if (entry?.shownIn === 'chromatin') {
    zoomToLevel('nucleosome')
    useViewStore.getState().setView('chromatin')
    return
  }
  useLabStore.getState().set({ scene: 'structures', structureId })
  goToOrganelle('cytoskeleton')
}

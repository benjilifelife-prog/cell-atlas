import { create } from 'zustand'
import { atlas } from '../data/loader'
import { type CellEffect, type MetabolicStateId, organelleOf, type Perturbation, study } from '../data/study'

/** What the sidebar is being used for. */
export type StudyMode = 'explore' | 'course' | 'journeys' | 'break' | 'quiz' | 'ask'

interface StudyState {
  mode: StudyMode
  /** The journey being followed and the stop it has reached. */
  journey: { id: string; index: number } | null
  /** The toxin, drug or disease currently applied to the cell. */
  perturbationId: string | null
  metabolicState: MetabolicStateId | null
  setMode: (mode: StudyMode) => void
  setJourney: (journey: { id: string; index: number } | null) => void
  setPerturbation: (id: string | null) => void
  setMetabolicState: (state: MetabolicStateId | null) => void
}

/** Study tools layered on the atlas: guided journeys, breaking a step, fed and fasted. */
export const useStudyStore = create<StudyState>((set) => ({
  mode: 'explore',
  journey: null,
  perturbationId: null,
  metabolicState: null,
  setMode: (mode) => set({ mode }),
  setJourney: (journey) => set({ journey }),
  setPerturbation: (id) => set({ perturbationId: id }),
  setMetabolicState: (state) => set({ metabolicState: state }),
}))

const perturbationOf = (state: StudyState): Perturbation | undefined =>
  state.perturbationId ? study.perturbationById.get(state.perturbationId) : undefined

export const useActivePerturbation = () => useStudyStore(perturbationOf)
export const activePerturbation = () => perturbationOf(useStudyStore.getState())

/** Whether the active perturbation changes the look of the whole cell in this way. */
export const useCellEffect = (effect: CellEffect) =>
  useStudyStore((state) => perturbationOf(state)?.cellEffects?.includes(effect) ?? false)

/** How the active perturbation hits a reaction directly, if it does. */
export const useHit = (reactionId: string) =>
  useStudyStore((state) => perturbationOf(state)?.targets.find((target) => target.reactionId === reactionId)?.effect)

/** How the current metabolic state changes a reaction; undefined when no state is set or it is unaffected. */
export function useFlux(reactionId: string) {
  const state = useStudyStore((s) => s.metabolicState)
  const reaction = atlas.reactionById.get(reactionId)
  return state && reaction ? study.fluxOf(reaction, state) : undefined
}

const affectedCache = new WeakMap<Perturbation, Set<string>>()

/** Organelles where the perturbation acts or has consequences. */
export function affectedOrganelles(perturbation: Perturbation): Set<string> {
  let affected = affectedCache.get(perturbation)
  if (!affected) {
    affected = new Set([
      ...perturbation.targets.map((target) => atlas.reactionById.get(target.reactionId)!.organelle),
      ...perturbation.cascade.map(organelleOf),
    ])
    affectedCache.set(perturbation, affected)
  }
  return affected
}

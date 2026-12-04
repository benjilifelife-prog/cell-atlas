import { create } from 'zustand'
import { chromatin, type ChromatinStateId, type LevelId } from '../data/chromatin'
import type { Representation } from '../scene/structures/StructureModel'

interface ChromatinControls {
  /** How the histones of the real nucleosome are drawn. */
  representation: Representation
  state: ChromatinStateId
  set: (change: Partial<Pick<ChromatinControls, 'representation' | 'state'>>) => void
}
export const useChromatinStore = create<ChromatinControls>((set) => ({ representation: 'atoms', state: 'euchromatin', set: (change) => set(change) }))

const START = chromatin.levels[0].widthNm
/** The field of view: its width in nanometres, as a logarithm, and where it is heading. The scene advances it. */
export const chromatinClock = { logWidth: Math.log(START), target: Math.log(START) }
export const chromatinField = () => Math.exp(chromatinClock.logWidth)

/** Zooms to the scale at which a level of packing fills the view. */
export function zoomToLevel(id: LevelId) {
  chromatinClock.target = Math.log(chromatin.levels.find((level) => level.id === id)!.widthNm)
}

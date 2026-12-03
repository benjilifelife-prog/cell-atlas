import { create } from 'zustand'

export type Vec3 = [number, number, number]

/** What the camera is flown to: one instance of an organelle and the sphere that frames it. */
export interface FocusTarget {
  organelleId: string
  instance: number
  center: Vec3
  radius: number
}

export interface HoverTarget {
  organelleId: string
  instance: number
}

interface AtlasState {
  focus: FocusTarget | null
  hovered: HoverTarget | null
  /** The reaction whose panel is open; always one located in the focused organelle. */
  selectedReactionId: string | null
  hoveredReactionId: string | null
  showLabels: boolean
  focusOn: (target: FocusTarget) => void
  clearFocus: () => void
  setHovered: (target: HoverTarget | null) => void
  selectReaction: (reactionId: string | null) => void
  setHoveredReaction: (reactionId: string | null) => void
  toggleLabels: () => void
  /** Escape: close the reaction panel if one is open, otherwise return to the whole cell. */
  stepBack: () => void
}

const sameHover = (a: HoverTarget | null, b: HoverTarget | null) =>
  a?.organelleId === b?.organelleId && a?.instance === b?.instance

export const useAtlasStore = create<AtlasState>((set) => ({
  focus: null,
  hovered: null,
  selectedReactionId: null,
  hoveredReactionId: null,
  showLabels: true,
  focusOn: (target) => set({ focus: target, hovered: null, selectedReactionId: null, hoveredReactionId: null }),
  clearFocus: () => set({ focus: null, selectedReactionId: null, hoveredReactionId: null }),
  // Called on every pointer move, so skip the update when nothing changed.
  setHovered: (target) => set((state) => (sameHover(state.hovered, target) ? state : { hovered: target })),
  selectReaction: (reactionId) => set({ selectedReactionId: reactionId }),
  setHoveredReaction: (reactionId) => set({ hoveredReactionId: reactionId }),
  toggleLabels: () => set((state) => ({ showLabels: !state.showLabels })),
  stepBack: () =>
    set((state) =>
      state.selectedReactionId
        ? { selectedReactionId: null }
        : { focus: null, selectedReactionId: null, hoveredReactionId: null },
    ),
}))

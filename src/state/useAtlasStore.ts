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
  showLabels: boolean
  focusOn: (target: FocusTarget) => void
  clearFocus: () => void
  setHovered: (target: HoverTarget | null) => void
  toggleLabels: () => void
}

const sameHover = (a: HoverTarget | null, b: HoverTarget | null) =>
  a?.organelleId === b?.organelleId && a?.instance === b?.instance

export const useAtlasStore = create<AtlasState>((set) => ({
  focus: null,
  hovered: null,
  showLabels: true,
  focusOn: (target) => set({ focus: target, hovered: null }),
  clearFocus: () => set({ focus: null }),
  // Called on every pointer move, so skip the update when nothing changed.
  setHovered: (target) => set((state) => (sameHover(state.hovered, target) ? state : { hovered: target })),
  toggleLabels: () => set((state) => ({ showLabels: !state.showLabels })),
}))

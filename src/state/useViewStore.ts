import { Color } from 'three'
import { create } from 'zustand'
import { type ViewId, viewData } from '../data/views'
import { useAtlasStore } from './useAtlasStore'

interface ViewState {
  /** Which scene is shown: the cell, or one of the views that replace it. */
  view: ViewId
  /** The camera is riding a kinesin along a microtubule. */
  riding: boolean
  /** The cell is drawn as a fluorescence micrograph. */
  microscope: boolean
  /** Which stains are switched on, by id. */
  channels: Record<string, boolean>
  /**
   * Confocal optical section: where the thin slice in focus lies, from -1 (nearest the
   * viewer) to 1 (farthest). Null shows the whole depth of the cell at once.
   */
  section: number | null
  setView: (view: ViewId) => void
  setRiding: (riding: boolean) => void
  setMicroscope: (on: boolean) => void
  toggleChannel: (id: string) => void
  setSection: (section: number | null) => void
}

export const useViewStore = create<ViewState>((set) => ({
  view: 'cell',
  riding: false,
  microscope: false,
  channels: Object.fromEntries(viewData.stains.map((stain) => [stain.id, stain.default])),
  section: null,
  setView: (view) => {
    useAtlasStore.getState().clearFocus()
    set({ view, riding: false, microscope: false, section: null })
  },
  setRiding: (riding) => {
    if (riding) useAtlasStore.getState().clearFocus()
    set(riding ? { riding, microscope: false, section: null } : { riding })
  },
  setMicroscope: (on) => {
    if (on) useAtlasStore.getState().clearFocus()
    set(on ? { microscope: on, riding: false } : { microscope: on, section: null })
  },
  toggleChannel: (id) => set((state) => ({ channels: { ...state.channels, [id]: !state.channels[id] } })),
  setSection: (section) => set({ section }),
}))

/** True while clicking an organelle should do nothing: the cell is being looked at, not explored. */
export const isSightseeing = () => {
  const { riding, microscope } = useViewStore.getState()
  return riding || microscope
}

let stainKey = ''
let stainColors = new Map<string, Color>()

/**
 * The colour each stained structure fluoresces in, keyed by "organelle" or
 * "organelle:part", for the stains now switched on. Undefined when microscope mode is off.
 */
export function activeStains(): Map<string, Color> | undefined {
  const { microscope, channels } = useViewStore.getState()
  if (!microscope) return undefined
  const key = viewData.stains.map((stain) => (channels[stain.id] ? '1' : '0')).join('')
  if (key !== stainKey) {
    stainKey = key
    stainColors = new Map()
    for (const stain of viewData.stains) {
      if (!channels[stain.id]) continue
      for (const target of stain.targets) if (!stainColors.has(target)) stainColors.set(target, new Color(stain.color))
    }
  }
  return stainColors
}

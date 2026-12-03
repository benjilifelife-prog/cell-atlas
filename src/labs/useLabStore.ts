import { create } from 'zustand'
import { structureIndex } from '../data/structures'
import type { Representation } from '../scene/structures/StructureModel'
import { lab, type LabScene } from './labData'

interface LabState {
  scene: LabScene
  tubulin: number
  hydrolysis: number
  microtubuleDrug: string | null
  actin: number
  /** Which actin regulators are present, by id. */
  regulators: Record<string, boolean>
  actinDrug: string | null
  atp: number
  /** The non-hydrolysable ATP analogue is in the buffer. */
  analogue: boolean
  /** The real structure on show, by PDB id, and how it is drawn. */
  structureId: string
  representation: Representation
  set: (change: Partial<Omit<LabState, 'set' | 'toggleRegulator'>>) => void
  toggleRegulator: (id: string) => void
}

/** What the experimenter has set in the cytoskeleton lab. */
export const useLabStore = create<LabState>((set) => ({
  scene: 'microtubule',
  tubulin: lab.microtubule.controls.tubulin.default,
  hydrolysis: lab.microtubule.controls.hydrolysis.default,
  microtubuleDrug: null,
  actin: lab.actin.controls.actin.default,
  regulators: Object.fromEntries(lab.actin.regulators.map((regulator) => [regulator.id, regulator.default])),
  actinDrug: null,
  atp: lab.motors.controls.atp.default,
  analogue: false,
  structureId: structureIndex.structures[0].id,
  representation: 'atoms',
  set: (change) => set(change),
  toggleRegulator: (id) => set((state) => ({ regulators: { ...state.regulators, [id]: !state.regulators[id] } })),
}))

/**
 * Live measurements from the running simulations. The scenes write here every frame and
 * the lab panel reads a few times a second, which keeps the numbers out of React's way.
 */
export const labReadout = {
  microtubule: { meanLength: 0, growing: 0, catastrophesPerMinute: 0 },
  /** Recent lengths of one microtubule, oldest first, for the trace in the panel. */
  lengthTrace: [] as number[],
  actin: { edgeSpeed: 0, filaments: 0, freeMonomers: 1 },
  /** For each motor: which of the four stages of its step it is in, and its speed in nm/s. */
  motors: {} as Record<string, { stage: number; speed: number }>,
}

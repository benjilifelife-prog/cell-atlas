import raw from '@data/structures.json'
import { z } from 'zod'

// Experimentally determined structures from the Protein Data Bank. The index
// (data/structures.json) says what each one is and what to look for; the coordinates are
// in data/structures/<id>.json, written by tools/build_structures.py from the PDB's own
// files, and are loaded only when a structure is first shown.

const entrySchema = z.strictObject({
  /** PDB identifier. */
  id: z.string().regex(/^[0-9][A-Z0-9]{3}$/),
  name: z.string(),
  /** Where the atlas shows it: the cytoskeleton lab unless said otherwise. */
  shownIn: z.enum(['cytoskeleton', 'chromatin']).default('cytoskeleton'),
  summary: z.string(),
  lookFor: z.array(z.string()),
  /** How the chains are grouped, named and coloured. */
  chains: z.array(z.strictObject({ ids: z.array(z.string()), label: z.string(), color: z.string().regex(/^#[0-9a-f]{6}$/) })),
  /** Names for the small molecules worth pointing out, by their PDB component id. */
  ligands: z.array(z.strictObject({ id: z.string(), label: z.string() })),
  /** Degrees about x, y and z that turn the stored frame to the best first view. */
  view: z.tuple([z.number(), z.number(), z.number()]),
  verified: z.boolean(),
})

const indexSchema = z.strictObject({ title: z.string(), intro: z.string(), note: z.string(), structures: z.array(entrySchema) })

export const structureIndex = indexSchema.parse(raw)
/** The structures offered in the cytoskeleton lab. */
export const labStructures = structureIndex.structures.filter((entry) => entry.shownIn === 'cytoskeleton')
export type StructureEntry = z.infer<typeof entrySchema>

/** One file of coordinates. Positions are flat x, y, z lists in units of 0.1 Å. */
export interface StructureData {
  id: string
  source: { title: string; method: string; resolutionAngstrom: number | null; journal: string | null; year: number | null; doi: string | null; url: string }
  /** How the coordinates are oriented. */
  frame: string
  chains: {
    id: string
    description: string
    organism: string | null
    residues: number
    /** One letter per atom: C, N, O, S, or X for anything else. */
    elements: string
    xyz: number[]
    /** A strand of DNA or RNA, whose trace runs through its phosphorus atoms. */
    nucleic?: boolean
    /** The alpha carbons in order, and the indices at which the modelled chain is interrupted. */
    trace: number[]
    breaks: number[]
  }[]
  ligands: { id: string; name: string; chain: string; atoms: string[]; elements: string[]; xyz: number[]; bonds: [number, number][] }[]
  /** 6DPU only: the chains of its middle protofilament from minus to plus end, and the dimer the atlas zooms into. */
  protofilament?: string[]
  dimer?: { alpha: string; beta: string; nextAlpha: string }
  interDimerContact?: [number, number, number]
}

/** Nanometres per stored unit. */
export const NM = 0.01

const files = import.meta.glob<StructureData>('/data/structures/*.json', { import: 'default' })
const loaded = new Map<string, Promise<StructureData>>()

/** The coordinates of a structure, fetched once. */
export function loadStructure(id: string): Promise<StructureData> {
  let pending = loaded.get(id)
  if (!pending) {
    const load = files[`/data/structures/${id.toLowerCase()}.json`]
    if (!load) return Promise.reject(new Error(`No coordinates for structure ${id}`))
    pending = load()
    loaded.set(id, pending)
  }
  return pending
}

export const structureFiles = Object.keys(files)

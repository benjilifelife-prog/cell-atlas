import raw from '@data/chromatin.json'
import { z } from 'zod'
import { atlas } from './loader'
import { structureIndex } from './structures'

// The chromosome packing view: each level of folding from the DNA double helix to a
// mitotic chromosome, what holds it together, and the two states of chromatin.

const levelId = z.enum(['dna', 'nucleosome', 'beads', 'fibre', 'loops', 'chromosome'])
const stateId = z.enum(['euchromatin', 'heterochromatin'])
const color = z.string().regex(/^#[0-9a-f]{6}$/)

const schema = z.strictObject({
  note: z.string(),
  /** Why DNA has to be packed at all. */
  problem: z.array(z.string()).min(1),
  /** The four bases, in an order in which each pairs with the one at the other end: A, C, G, T. */
  bases: z.array(z.strictObject({ id: z.string(), name: z.string(), color })).length(4),
  /** Smallest first. `widthNm` is how much of the world the view spans when the level fills it. */
  levels: z.array(
    z.strictObject({
      id: levelId,
      name: z.string(),
      size: z.string(),
      widthNm: z.number().positive(),
      packing: z.string(),
      description: z.string(),
      heldBy: z.string(),
      /** Reactions in the atlas that act at this level. */
      reactions: z.array(z.string()),
      /** Text for the points the scene marks, by the scene's own keys. */
      labels: z.record(z.string(), z.string()),
    }),
  ),
  states: z.array(z.strictObject({ id: stateId, name: z.string(), summary: z.string(), traits: z.array(z.string()), markColor: color, reactionId: z.string() })).length(2),
  /** The structure drawn at the nucleosome level. */
  structureId: z.string(),
})

export const chromatin = schema.parse(raw)
export type LevelId = z.infer<typeof levelId>
export type ChromatinStateId = z.infer<typeof stateId>
export type ChromatinLevel = (typeof chromatin.levels)[number]

for (const id of [...chromatin.levels.flatMap((level) => level.reactions), ...chromatin.states.map((state) => state.reactionId)]) {
  if (!atlas.reactionById.has(id)) throw new Error(`chromatin.json: unknown reaction "${id}"`)
}
export const nucleosomeEntry = structureIndex.structures.find((entry) => entry.id === chromatin.structureId)!
if (!nucleosomeEntry) throw new Error(`chromatin.json: unknown structure "${chromatin.structureId}"`)

/** The narrowest and widest fields of view the zoom allows, in nanometres. */
export const NARROWEST = chromatin.levels[0].widthNm * 0.75
export const WIDEST = chromatin.levels.at(-1)!.widthNm * 1.2

/** The level whose scale is nearest to a field of view `widthNm` wide. */
export function levelAt(widthNm: number): ChromatinLevel {
  return chromatin.levels.reduce((best, level) => (Math.abs(Math.log(level.widthNm / widthNm)) < Math.abs(Math.log(best.widthNm / widthNm)) ? level : best))
}

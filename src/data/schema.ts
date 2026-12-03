import { z } from 'zod'

// Shapes of the JSON files in /data. Database IDs are either null or must look like a
// real ID of that database, which catches typos and placeholder values.

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ids are lower-case words joined by hyphens')
const text = z.string().min(1)
const idOrNull = (pattern: RegExp, example: string) =>
  z.string().regex(pattern, `expected an ID like ${example}, or null`).nullable()

const UNIPROT_ACCESSION = /^([OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9]([A-Z][A-Z0-9]{2}[0-9]){1,2})$/

export const organelleSchema = z.strictObject({
  id,
  name: text,
  description: text,
  subCompartments: z.array(z.strictObject({ id, name: text })).default([]),
})

export const pathwaySchema = z.strictObject({
  id,
  name: text,
  description: text,
  /** The last step feeds the first, as in the TCA and urea cycles. */
  cyclic: z.boolean().default(false),
  /** Reaction ids in the order they occur. */
  steps: z.array(id).min(1),
})

const locationSchema = z.strictObject({ organelle: id, subCompartment: id })

export const reactionSchema = z.strictObject({
  id,
  name: text,
  pathway: id,
  organelle: id,
  subCompartment: id,
  equation: text,
  enzyme: z.strictObject({
    name: text,
    gene: text.nullable(),
    uniprotId: idOrNull(UNIPROT_ACCESSION, 'P12345'),
    ecNumber: idOrNull(/^\d+\.\d+\.\d+\.(\d+|-)$/, '1.1.1.37'),
    /** For multi-subunit enzymes: which subunit is listed and what the others are. */
    note: text.optional(),
  }),
  substrates: z.array(text).min(1),
  products: z.array(text).min(1),
  cofactors: z.array(text),
  regulators: z.array(z.strictObject({ name: text, effect: z.enum(['activator', 'inhibitor']) })),
  summary: text,
  sources: z.strictObject({
    reactomeId: idOrNull(/^R-HSA-\d+$/, 'R-HSA-70975'),
    rheaId: idOrNull(/^RHEA:\d+$/, 'RHEA:16845'),
    keggId: idOrNull(/^R\d{5}$/, 'R00351'),
  }),
  /** For transporters: the two compartments the reaction moves its cargo between. */
  transport: z.strictObject({ from: locationSchema, to: locationSchema }).optional(),
  verified: z.boolean(),
})

export type Organelle = z.infer<typeof organelleSchema>
export type Pathway = z.infer<typeof pathwaySchema>
export type Reaction = z.infer<typeof reactionSchema>

import journeysJson from '@data/journeys.json'
import perturbationsJson from '@data/perturbations.json'
import statesJson from '@data/states.json'
import { z } from 'zod'
import type { Atlas } from './atlas'
import { atlas } from './loader'
import type { Reaction } from './schema'

// Study material layered on top of the atlas: things that break a reaction (toxins, drugs,
// inherited diseases), how the fed and fasted states change flux, and guided journeys.
// Like the reactions, every entry starts unverified.

/** A place in the cell: a reaction (which fixes the organelle) or an organelle as a whole. */
const stopSchema = z.strictObject({
  reactionId: z.string().optional(),
  organelle: z.string().optional(),
  text: z.string().min(1),
})

const cellEffect = z.enum(['swelling', 'microtubules-lost', 'glycogen-overload', 'lipid-overload'])

const perturbationSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  kind: z.enum(['toxin', 'drug', 'disease']),
  /** For diseases. */
  gene: z.string().nullable().optional(),
  inheritance: z.string().nullable().optional(),
  /** OMIM number of the disease, or null if not looked up. */
  omimId: z.number().int().nullable().optional(),
  /** The reactions hit directly. */
  targets: z.array(z.strictObject({ reactionId: z.string(), effect: z.enum(['blocks', 'disrupts']) })).min(1),
  mechanism: z.string().min(1),
  /** The consequences, in order, each at the place where it happens. */
  cascade: z.array(stopSchema).min(1),
  accumulates: z.array(z.string()),
  depleted: z.array(z.string()),
  note: z.string().optional(),
  /** Visible changes to the whole cell while this is active. */
  cellEffects: z.array(cellEffect).optional(),
  verified: z.boolean(),
})

const journeySchema = z.strictObject({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  stops: z.array(stopSchema).min(2),
  verified: z.boolean(),
})

const flux = z.enum(['up', 'down', 'same'])
const statesSchema = z.strictObject({
  states: z.array(z.strictObject({ id: z.enum(['fed', 'fasted']), name: z.string(), signal: z.string(), description: z.string() })),
  /** How each state changes a whole pathway. */
  pathways: z.array(z.strictObject({ pathwayId: z.string(), fed: flux, fasted: flux, why: z.string() })),
  /** Individual steps that differ from their pathway, or whose regulation is worth explaining. */
  reactions: z.array(z.strictObject({ reactionId: z.string(), fed: flux, fasted: flux, why: z.string() })),
})

export type Stop = z.infer<typeof stopSchema>
export type Perturbation = z.infer<typeof perturbationSchema>
export type Journey = z.infer<typeof journeySchema>
export type CellEffect = z.infer<typeof cellEffect>
export type Flux = z.infer<typeof flux>
export type MetabolicStateId = 'fed' | 'fasted'

export interface RawStudy {
  perturbations: unknown
  journeys: unknown
  states: unknown
}

/** Validates the study files against their schemas and against the atlas they refer to. */
export function buildStudy(raw: RawStudy, atlas: Atlas) {
  const problems: string[] = []
  const parse = <T>(schema: z.ZodType<T>, value: unknown, file: string): T | undefined => {
    const result = schema.safeParse(value)
    if (result.success) return result.data
    for (const issue of result.error.issues) problems.push(`${file}: ${issue.path.join('.')}: ${issue.message}`)
    return undefined
  }
  const perturbations = parse(z.array(perturbationSchema), raw.perturbations, 'perturbations.json') ?? []
  const journeys = parse(z.array(journeySchema), raw.journeys, 'journeys.json') ?? []
  const states = parse(statesSchema, raw.states, 'states.json') ?? { states: [], pathways: [], reactions: [] }

  const checkReaction = (where: string, id: string) => {
    if (!atlas.reactionById.has(id)) problems.push(`${where}: unknown reaction "${id}"`)
  }
  const checkStop = (where: string, stop: Stop) => {
    if (stop.reactionId) checkReaction(where, stop.reactionId)
    else if (!stop.organelle) problems.push(`${where}: needs a reactionId or an organelle`)
    if (stop.organelle && !atlas.organelleById.has(stop.organelle)) problems.push(`${where}: unknown organelle "${stop.organelle}"`)
  }
  const unique = (items: { id: string }[], kind: string) => {
    const seen = new Set<string>()
    for (const { id } of items) {
      if (seen.has(id)) problems.push(`duplicate ${kind} id "${id}"`)
      seen.add(id)
    }
  }
  unique(perturbations, 'perturbation')
  unique(journeys, 'journey')
  for (const perturbation of perturbations) {
    const where = `perturbation "${perturbation.id}"`
    perturbation.targets.forEach((target) => checkReaction(where, target.reactionId))
    perturbation.cascade.forEach((stop, i) => checkStop(`${where} cascade ${i + 1}`, stop))
  }
  for (const journey of journeys) journey.stops.forEach((stop, i) => checkStop(`journey "${journey.id}" stop ${i + 1}`, stop))
  for (const entry of states.pathways) {
    if (!atlas.pathwayById.has(entry.pathwayId)) problems.push(`states.json: unknown pathway "${entry.pathwayId}"`)
  }
  for (const entry of states.reactions) checkReaction('states.json', entry.reactionId)

  if (problems.length > 0) {
    throw new Error(`Invalid study data:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`)
  }

  const fluxByReaction = new Map(states.reactions.map((entry) => [entry.reactionId, entry]))
  const fluxByPathway = new Map(states.pathways.map((entry) => [entry.pathwayId, entry]))

  return {
    perturbations,
    journeys,
    states: states.states,
    perturbationById: new Map(perturbations.map((perturbation) => [perturbation.id, perturbation])),
    journeyById: new Map(journeys.map((journey) => [journey.id, journey])),
    /** How a metabolic state changes a reaction, and why; undefined if it is unaffected. */
    fluxOf(reaction: Reaction, state: MetabolicStateId): { flux: Flux; why: string } | undefined {
      const entry = fluxByReaction.get(reaction.id) ?? fluxByPathway.get(reaction.pathway)
      return entry && { flux: entry[state], why: entry.why }
    },
    pathwayFlux(pathwayId: string, state: MetabolicStateId): Flux | undefined {
      return fluxByPathway.get(pathwayId)?.[state]
    },
    /** Everything in the study data that hits this reaction directly. */
    perturbationsOf(reactionId: string): Perturbation[] {
      return perturbations.filter((perturbation) => perturbation.targets.some((target) => target.reactionId === reactionId))
    },
  }
}

export const study = buildStudy({ perturbations: perturbationsJson, journeys: journeysJson, states: statesJson }, atlas)

/** The organelle a stop is in. */
export function organelleOf(stop: Stop): string {
  return stop.reactionId ? atlas.reactionById.get(stop.reactionId)!.organelle : stop.organelle!
}

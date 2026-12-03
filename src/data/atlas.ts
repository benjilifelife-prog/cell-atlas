import { z } from 'zod'
import { type Organelle, organelleSchema, type Pathway, pathwaySchema, type Reaction, reactionSchema } from './schema'

export interface RawAtlas {
  organelles: unknown
  pathways: unknown
  /** Contents of each file in data/reactions, by file name. */
  reactionFiles: Record<string, unknown>
}

export interface Atlas {
  organelles: Organelle[]
  pathways: Pathway[]
  reactions: Reaction[]
  organelleById: Map<string, Organelle>
  pathwayById: Map<string, Pathway>
  reactionById: Map<string, Reaction>
}

function parse<T>(schema: z.ZodType<T>, value: unknown, file: string, problems: string[]): T | undefined {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  for (const issue of result.error.issues) problems.push(`${file}: ${issue.path.join('.')}: ${issue.message}`)
  return undefined
}

function index<T extends { id: string }>(items: T[], kind: string, problems: string[]): Map<string, T> {
  const byId = new Map<string, T>()
  for (const item of items) {
    if (byId.has(item.id)) problems.push(`duplicate ${kind} id "${item.id}"`)
    byId.set(item.id, item)
  }
  return byId
}

/**
 * Validates the raw JSON and the references between files, and throws one error listing
 * every problem found. Each reaction must sit in a declared sub-compartment of a known
 * organelle and appear exactly once in the steps of the pathway it names.
 */
export function buildAtlas(raw: RawAtlas): Atlas {
  const problems: string[] = []

  const organelles = parse(z.array(organelleSchema), raw.organelles, 'organelles.json', problems) ?? []
  const pathways = parse(z.array(pathwaySchema), raw.pathways, 'pathways.json', problems) ?? []
  const reactions = Object.entries(raw.reactionFiles).flatMap(
    ([file, contents]) => parse(z.array(reactionSchema), contents, `reactions/${file}`, problems) ?? [],
  )

  const organelleById = index(organelles, 'organelle', problems)
  const pathwayById = index(pathways, 'pathway', problems)
  const reactionById = index(reactions, 'reaction', problems)

  const checkLocation = (where: string, organelleId: string, subCompartmentId: string) => {
    const organelle = organelleById.get(organelleId)
    if (!organelle) {
      problems.push(`${where}: unknown organelle "${organelleId}"`)
    } else if (!organelle.subCompartments.some((sub) => sub.id === subCompartmentId)) {
      problems.push(`${where}: "${subCompartmentId}" is not a sub-compartment of "${organelleId}"`)
    }
  }

  for (const reaction of reactions) {
    const where = `reaction "${reaction.id}"`
    checkLocation(where, reaction.organelle, reaction.subCompartment)
    if (reaction.transport) {
      checkLocation(`${where} transport.from`, reaction.transport.from.organelle, reaction.transport.from.subCompartment)
      checkLocation(`${where} transport.to`, reaction.transport.to.organelle, reaction.transport.to.subCompartment)
    }
    const pathway = pathwayById.get(reaction.pathway)
    if (!pathway) {
      problems.push(`${where}: unknown pathway "${reaction.pathway}"`)
    } else if (pathway.steps.filter((step) => step === reaction.id).length !== 1) {
      problems.push(`${where}: must appear exactly once in the steps of pathway "${pathway.id}"`)
    }
  }

  for (const pathway of pathways) {
    for (const step of pathway.steps) {
      const reaction = reactionById.get(step)
      if (!reaction) {
        problems.push(`pathway "${pathway.id}": step "${step}" is not a reaction`)
      } else if (reaction.pathway !== pathway.id) {
        problems.push(`pathway "${pathway.id}": step "${step}" belongs to pathway "${reaction.pathway}"`)
      }
    }
  }

  if (problems.length > 0) {
    throw new Error(`Invalid atlas data:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`)
  }
  return { organelles, pathways, reactions, organelleById, pathwayById, reactionById }
}

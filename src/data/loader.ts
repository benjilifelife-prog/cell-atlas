import organelles from '@data/organelles.json'
import pathways from '@data/pathways.json'
import { buildAtlas } from './atlas'
import type { Reaction } from './schema'

// Every file in data/reactions is picked up automatically; adding a pathway file needs no code change.
const reactionFiles = import.meta.glob('/data/reactions/*.json', { eager: true, import: 'default' })

/** All the biology in the app, validated once at start-up. */
export const atlas = buildAtlas({ organelles, pathways, reactionFiles })

export interface PathwaySteps {
  pathwayId: string
  reactions: Reaction[]
}

/** The reactions located in an organelle, grouped by pathway and in pathway order. */
export function reactionsIn(organelleId: string): PathwaySteps[] {
  return atlas.pathways
    .map((pathway) => ({
      pathwayId: pathway.id,
      reactions: pathway.steps
        .map((step) => atlas.reactionById.get(step)!)
        .filter((reaction) => reaction.organelle === organelleId),
    }))
    .filter((group) => group.reactions.length > 0)
}

/** Position of a reaction within its pathway, counting from 1. */
export function stepNumber(reaction: Reaction): number {
  return atlas.pathwayById.get(reaction.pathway)!.steps.indexOf(reaction.id) + 1
}

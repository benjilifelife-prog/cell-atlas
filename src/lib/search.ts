import type { Atlas } from '../data/atlas'
import type { Reaction } from '../data/schema'
import type { ReactionFilter } from '../state/useAtlasStore'

const GREEK: Record<string, string> = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon' }

/**
 * Lower-case text with sub- and superscripts flattened (H₂O becomes h2o, NAD⁺ becomes nad+)
 * and Greek letters also spelled out, so that what people type matches what is displayed.
 */
function normalise(text: string): string {
  const plain = text.normalize('NFKD').toLowerCase()
  const spelled = plain.replace(/[αβγδε]/g, (letter) => GREEK[letter])
  return spelled === plain ? plain : `${plain} ${spelled}`
}

const searchText = new WeakMap<Reaction, string>()

/** Everything about a reaction that a search should be able to find it by. */
function textOf(reaction: Reaction, atlas: Atlas): string {
  let text = searchText.get(reaction)
  if (text === undefined) {
    text = normalise(
      [
        reaction.name,
        reaction.equation,
        reaction.enzyme.name,
        reaction.enzyme.gene,
        reaction.enzyme.uniprotId,
        reaction.enzyme.ecNumber,
        ...reaction.substrates,
        ...reaction.products,
        ...reaction.cofactors,
        ...reaction.regulators.map((regulator) => regulator.name),
        atlas.pathwayById.get(reaction.pathway)?.name,
        atlas.organelleById.get(reaction.organelle)?.name,
      ]
        .filter(Boolean)
        .join(' '),
    )
    searchText.set(reaction, text)
  }
  return text
}

export function isFiltering(filter: ReactionFilter): boolean {
  return filter.query.trim() !== '' || filter.pathwayId !== null || filter.organelleId !== null
}

/**
 * Reactions matching the filter, in pathway order. Every word of the query must appear
 * somewhere in the reaction's name, equation, enzyme, participants, pathway or organelle.
 */
export function searchReactions(atlas: Atlas, filter: ReactionFilter): Reaction[] {
  const words = normalise(filter.query).split(/\s+/).filter(Boolean)
  return atlas.pathways
    .flatMap((pathway) => pathway.steps.map((step) => atlas.reactionById.get(step)!))
    .filter(
      (reaction) =>
        (filter.pathwayId === null || reaction.pathway === filter.pathwayId) &&
        (filter.organelleId === null || reaction.organelle === filter.organelleId) &&
        words.every((word) => textOf(reaction, atlas).includes(word)),
    )
}

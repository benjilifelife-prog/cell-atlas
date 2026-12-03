import type { Atlas } from './atlas'

/** One end of a link: an organelle, and the reaction there if the link is tied to one. */
export interface LinkEnd {
  organelleId: string
  reactionId?: string
}

/** A point where a pathway passes from one organelle to another. */
export interface CompartmentLink {
  pathwayId: string
  from: LinkEnd
  to: LinkEnd
}

const sameEnd = (a: LinkEnd, b: LinkEnd) => a.organelleId === b.organelleId

/**
 * The links between organelles along a pathway. They are not stored in the data but
 * derived from it in two ways:
 *  - two consecutive steps located in different organelles (for a cyclic pathway the
 *    last step also leads back to the first);
 *  - a transporter whose `transport` field names a compartment in another organelle,
 *    where no neighbouring step already makes that connection.
 */
export function compartmentLinks(atlas: Atlas, pathwayId: string): CompartmentLink[] {
  const pathway = atlas.pathwayById.get(pathwayId)
  if (!pathway) return []
  const steps = pathway.steps.map((step) => atlas.reactionById.get(step)!)
  const links: CompartmentLink[] = []

  const pairs = steps.slice(1).map((step, i) => [steps[i], step])
  if (pathway.cyclic && steps.length > 1) pairs.push([steps[steps.length - 1], steps[0]])
  for (const [from, to] of pairs) {
    if (from.organelle === to.organelle) continue
    links.push({
      pathwayId,
      from: { organelleId: from.organelle, reactionId: from.id },
      to: { organelleId: to.organelle, reactionId: to.id },
    })
  }

  for (const reaction of steps) {
    const { transport } = reaction
    if (!transport || transport.from.organelle === transport.to.organelle) continue
    const here: LinkEnd = { organelleId: reaction.organelle, reactionId: reaction.id }
    const link: CompartmentLink =
      transport.from.organelle === reaction.organelle
        ? { pathwayId, from: here, to: { organelleId: transport.to.organelle } }
        : { pathwayId, from: { organelleId: transport.from.organelle }, to: here }
    const alreadyLinked = links.some(
      (other) =>
        sameEnd(other.from, link.from) &&
        sameEnd(other.to, link.to) &&
        (other.from.reactionId === reaction.id || other.to.reactionId === reaction.id),
    )
    if (!alreadyLinked) links.push(link)
  }

  return links
}

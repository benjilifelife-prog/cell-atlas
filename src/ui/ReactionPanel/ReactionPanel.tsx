import { atlas, stepNumber } from '../../data/loader'
import type { Reaction } from '../../data/schema'
import { useAtlasStore } from '../../state/useAtlasStore'
import { StepBadge } from '../StepBadge'
import { ReactionAnimation } from './ReactionAnimation'
import { EnzymeCard, Participants, SourceLinks } from './ReactionDetails'

/** Previous and next reaction in the pathway, staying within the organelle being viewed. */
function neighbours(reaction: Reaction): { previous?: Reaction; next?: Reaction } {
  const pathway = atlas.pathwayById.get(reaction.pathway)!
  const here = pathway.steps
    .map((step) => atlas.reactionById.get(step)!)
    .filter((step) => step.organelle === reaction.organelle)
  const at = here.indexOf(reaction)
  const wrap = pathway.cyclic && here.length === pathway.steps.length
  const pick = (i: number) => (wrap ? here[(i + here.length) % here.length] : here[i])
  return { previous: pick(at - 1), next: pick(at + 1) }
}

function locationOf(reaction: Reaction): string {
  const organelle = atlas.organelleById.get(reaction.organelle)!
  const subCompartment = organelle.subCompartments.find((sub) => sub.id === reaction.subCompartment)!
  return `${organelle.name} · ${subCompartment.name}`
}

/** Everything about the selected reaction, with buttons to walk through its pathway. */
export function ReactionPanel() {
  const reactionId = useAtlasStore((state) => state.selectedReactionId)
  const selectReaction = useAtlasStore((state) => state.selectReaction)
  const reaction = reactionId ? atlas.reactionById.get(reactionId) : undefined
  if (!reaction) return null

  const pathway = atlas.pathwayById.get(reaction.pathway)!
  const { previous, next } = neighbours(reaction)

  return (
    <aside className="reaction-panel">
      <header>
        <div className="reaction-panel-pathway">
          <StepBadge reaction={reaction} />
          <span>
            {pathway.name} · step {stepNumber(reaction)} of {pathway.steps.length}
          </span>
          <button type="button" className="icon-button" aria-label="Close" onClick={() => selectReaction(null)}>
            ×
          </button>
        </div>
        <h2>{reaction.name}</h2>
        <p className="reaction-panel-location">{locationOf(reaction)}</p>
      </header>

      <p className="equation">{reaction.equation}</p>
      <ReactionAnimation reaction={reaction} />
      <p className="summary">{reaction.summary}</p>
      <EnzymeCard enzyme={reaction.enzyme} />
      <Participants reaction={reaction} />
      <SourceLinks reaction={reaction} />

      <nav className="reaction-panel-steps">
        <button type="button" className="button" disabled={!previous} onClick={() => previous && selectReaction(previous.id)}>
          ← {previous?.name ?? 'Start of pathway'}
        </button>
        <button type="button" className="button" disabled={!next} onClick={() => next && selectReaction(next.id)}>
          {next?.name ?? 'End of pathway'} →
        </button>
      </nav>
    </aside>
  )
}

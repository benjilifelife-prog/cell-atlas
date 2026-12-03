import type { CSSProperties } from 'react'
import { atlas, stepNumber } from '../../data/loader'
import type { Reaction } from '../../data/schema'
import { goToReaction } from '../../scene/navigation'
import { pathwayColor } from '../../scene/palette'
import { useAtlasStore } from '../../state/useAtlasStore'
import { StepBadge } from '../StepBadge'
import { ReactionAnimation } from './ReactionAnimation'
import { FailureList, ReactionContext } from './ReactionContext'
import { EnzymeCard, Participants, SourceLinks } from './ReactionDetails'

/** Previous and next reaction in the pathway, wherever in the cell they are. */
function neighbours(reaction: Reaction): { previous?: Reaction; next?: Reaction } {
  const pathway = atlas.pathwayById.get(reaction.pathway)!
  const steps = pathway.steps.map((step) => atlas.reactionById.get(step)!)
  const at = steps.indexOf(reaction)
  const pick = (i: number) => (pathway.cyclic && steps.length > 1 ? steps[(i + steps.length) % steps.length] : steps[i])
  return { previous: pick(at - 1), next: pick(at + 1) }
}

function locationOf(reaction: Reaction): string {
  const organelle = atlas.organelleById.get(reaction.organelle)!
  const subCompartment = organelle.subCompartments.find((sub) => sub.id === reaction.subCompartment)!
  return organelle.name === subCompartment.name ? organelle.name : `${organelle.name} · ${subCompartment.name}`
}

interface StepButtonProps {
  step: Reaction | undefined
  from: Reaction
  direction: 'previous' | 'next'
}

/** Moves to a neighbouring step, saying so when that step is in another organelle. */
function StepButton({ step, from, direction }: StepButtonProps) {
  const elsewhere = step && step.organelle !== from.organelle ? atlas.organelleById.get(step.organelle)!.name : undefined
  const label = step?.name ?? (direction === 'next' ? 'End of pathway' : 'Start of pathway')

  return (
    <button type="button" className="step-button" disabled={!step} onClick={() => step && goToReaction(step.id)}>
      <span className="step-button-name">{direction === 'next' ? `${label} →` : `← ${label}`}</span>
      {elsewhere && <span className="step-button-place">in {elsewhere}</span>}
    </button>
  )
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
    <aside className="reaction-panel" style={{ '--pathway': pathwayColor(pathway.id) } as CSSProperties}>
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

      <ReactionContext reaction={reaction} />
      <p className="equation">{reaction.equation}</p>
      <ReactionAnimation reaction={reaction} />
      <p className="summary">{reaction.summary}</p>
      <EnzymeCard enzyme={reaction.enzyme} />
      <Participants reaction={reaction} />
      <FailureList reaction={reaction} />
      <SourceLinks reaction={reaction} />

      <nav className="reaction-panel-steps">
        <StepButton step={previous} from={reaction} direction="previous" />
        <StepButton step={next} from={reaction} direction="next" />
      </nav>
    </aside>
  )
}

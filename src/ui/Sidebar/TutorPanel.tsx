import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { atlas } from '../../data/loader'
import { structureIndex } from '../../data/structures'
import { study } from '../../data/study'
import { useLabStore } from '../../labs/useLabStore'
import { hasLocalServer } from '../../lib/hosting'
import { type Citable, type CitationKind, parseAnswer } from '../../lib/tutor'
import { goToOrganelle, goToReaction, visitStop } from '../../scene/navigation'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useStudyStore } from '../../state/useStudyStore'
import { type ShownTurn, useTutorStore } from '../../state/useTutorStore'

const structureById = new Map(structureIndex.structures.map((entry) => [entry.id, entry]))
const citable: Citable = {
  reaction: (id) => atlas.reactionById.has(id),
  perturbation: (id) => study.perturbationById.has(id),
  organelle: (id) => atlas.organelleById.has(id),
  journey: (id) => study.journeyById.has(id),
  structure: (id) => structureById.has(id),
}

/** The name of a cited entry, whether it has been checked by hand, and how to go to it. */
function resolve(kind: CitationKind, id: string): { name: string; verified?: boolean; go: () => void } {
  const { setMode, setPerturbation, setJourney } = useStudyStore.getState()
  switch (kind) {
    case 'reaction': {
      const reaction = atlas.reactionById.get(id)!
      return { name: reaction.name, verified: reaction.verified, go: () => goToReaction(id) }
    }
    case 'organelle':
      return { name: atlas.organelleById.get(id)!.name, go: () => goToOrganelle(id) }
    case 'perturbation': {
      const perturbation = study.perturbationById.get(id)!
      return {
        name: perturbation.name,
        verified: perturbation.verified,
        go: () => {
          setPerturbation(id)
          setMode('break')
          useAtlasStore.getState().clearFocus()
        },
      }
    }
    case 'journey': {
      const journey = study.journeyById.get(id)!
      return {
        name: journey.name,
        verified: journey.verified,
        go: () => {
          setJourney({ id, index: 0 })
          setMode('journeys')
          visitStop(journey.stops[0])
        },
      }
    }
    case 'structure': {
      const entry = structureById.get(id)!
      return {
        name: `${entry.name} (PDB ${id})`,
        verified: entry.verified,
        go: () => {
          useLabStore.getState().set({ scene: 'structures', structureId: id })
          goToOrganelle('cytoskeleton')
        },
      }
    }
  }
}

/** An answer as paragraphs and short lists, with its citations as buttons. */
function Answer({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((block) => block.trim() !== '')
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        const isList = lines.every((line) => /^\s*[-•]\s+/.test(line))
        const inline = (content: string) =>
          parseAnswer(content, citable).map((segment, j) => {
            if (segment.type === 'text') return <span key={j}>{segment.text}</span>
            const { name, verified, go } = resolve(segment.kind, segment.id)
            return (
              <button
                key={j}
                type="button"
                className={verified === false ? 'cite is-unverified' : 'cite'}
                title={verified === false ? 'Go there. This entry has not yet been verified.' : 'Go there'}
                onClick={go}
              >
                {name}
              </button>
            )
          })
        return isList ? (
          <ul key={i}>
            {lines.map((line, j) => (
              <li key={j}>{inline(line.replace(/^\s*[-•]\s+/, ''))}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(block)}</p>
        )
      })}
    </>
  )
}

function Turn({ turn, streaming }: { turn: ShownTurn; streaming: boolean }) {
  if (turn.role === 'user') return <p className="tutor-question">{turn.content}</p>
  return (
    <div className="tutor-answer">
      {turn.content && <Answer text={turn.content} />}
      {streaming && !turn.content && <p className="tutor-waiting">Reading the atlas…</p>}
      {turn.problem && <p className="tutor-problem">{turn.problem}</p>}
      {turn.usage && (
        <p className="tutor-usage" title={`Answered by ${turn.usage.model}`}>
          {turn.usage.cached > 0 ? 'Atlas read from cache' : 'Atlas read in full (cached for the next few minutes)'} ·{' '}
          {(turn.usage.input + turn.usage.cached).toLocaleString()} tokens in, {turn.usage.output.toLocaleString()} out
        </p>
      )}
    </div>
  )
}

/** Questions worth asking about whatever is on screen. */
function suggestions(): string[] {
  const { focus, selectedReactionId } = useAtlasStore.getState()
  const { perturbationId, metabolicState } = useStudyStore.getState()
  const reaction = selectedReactionId ? atlas.reactionById.get(selectedReactionId) : undefined
  const perturbation = perturbationId ? study.perturbationById.get(perturbationId) : undefined
  if (perturbation) return [`Walk me through what ${perturbation.name} does, step by step.`, 'Which of these effects would kill the cell first, and why?']
  if (reaction) return [`Why does the cell need ${reaction.name}?`, 'How is this step regulated, and what would happen if it stopped?', 'Quiz me on this pathway.']
  if (focus?.organelleId === 'cytoskeleton') {
    return ['Explain dynamic instability using the microtubule experiment.', 'Why does phalloidin stall the actin network?', 'Compare how kinesin, dynein and myosin V step.']
  }
  if (focus) return [`What are the most important reactions in the ${atlas.organelleById.get(focus.organelleId)!.name.toLowerCase()}?`, 'Quiz me on what happens here.']
  if (metabolicState) return [`What changes in the liver cell in the ${metabolicState} state, and why?`]
  return ['Why does cyanide make the cell swell?', 'How do microtubules and actin divide the work of moving a vesicle?', 'Which pathways cross the mitochondrial membrane, and why?']
}

/**
 * "Ask": a tutor that answers from the atlas's own data and links its answers back into
 * the cell. It runs through the local server, which holds the API key.
 */
const REPOSITORY = 'https://github.com/benjilifelife-prog/cell-atlas'

export function TutorPanel() {
  const { turns, busy, keyFound, ask, stop, clear, checkKey } = useTutorStore()
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)
  // Follow what is on screen, so the suggested questions keep up with it.
  useAtlasStore((state) => `${state.focus?.organelleId}:${state.selectedReactionId}`)
  useStudyStore((state) => `${state.perturbationId}:${state.metabolicState}`)

  useEffect(checkKey, [checkKey])
  useEffect(() => {
    // A block body, because newer browsers return a promise from scrollIntoView and an effect must not.
    void end.current?.scrollIntoView({ block: 'end' })
  }, [turns])

  const submit = (question: string) => {
    ask(question)
    setDraft('')
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Escape is the app's "step back" key; here it should only leave the box.
    if (event.key === 'Escape') {
      event.stopPropagation()
      event.currentTarget.blur()
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit(draft)
    }
  }

  return (
    <div className="tutor">
      <div className="tutor-turns">
        {turns.length === 0 && (
          <div className="tutor-welcome">
            <p>Ask about anything in the atlas. Answers come from its own data and link back to the place they describe.</p>
            {!hasLocalServer && (
              <p className="study-note">
                The tutor is switched off in this online copy, because it needs an API key that only a local copy can hold. To use it, run the atlas
                from its <a href={REPOSITORY} target="_blank" rel="noreferrer">source</a> with your own key.
              </p>
            )}
            {hasLocalServer && keyFound === false && (
              <p className="study-note">
                To switch the tutor on, copy <code>.env.example</code> to <code>.env.local</code>, put your Anthropic API key in it, and restart
                <code> npm run dev</code>. The key stays on this computer.
              </p>
            )}
            {suggestions().map((question) => (
              <button key={question} type="button" className="study-row" disabled={!hasLocalServer} onClick={() => submit(question)}>
                <span>{question}</span>
              </button>
            ))}
            <p className="lab-note">
              Most of the atlas has not yet been verified by hand, and the tutor can be wrong too. Unverified sources are marked with a dotted outline.
            </p>
          </div>
        )}
        {turns.map((turn, i) => (
          <Turn key={i} turn={turn} streaming={busy && i === turns.length - 1} />
        ))}
        <div ref={end} />
      </div>
      <form
        className="tutor-form"
        onSubmit={(event) => {
          event.preventDefault()
          submit(draft)
        }}
      >
        <textarea
          value={draft}
          rows={2}
          maxLength={4000}
          placeholder={hasLocalServer ? 'Ask a question…' : 'Switched off in this online copy'}
          aria-label="Question for the tutor"
          disabled={!hasLocalServer}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="tutor-actions">
          {turns.length > 0 && (
            <button type="button" className="text-button" onClick={clear}>
              New conversation
            </button>
          )}
          {busy ? (
            <button type="button" className="step-button" onClick={stop}>
              Stop
            </button>
          ) : (
            <button type="submit" className="step-button is-primary" disabled={draft.trim() === ''}>
              Ask
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

import { type CSSProperties, useEffect, useState } from 'react'
import { chromatin, levelAt, nucleosomeEntry } from '../../data/chromatin'
import { atlas } from '../../data/loader'
import { goToReaction } from '../../scene/navigation'
import { useStructure } from '../../scene/structures/useStructure'
import { chromatinClock, chromatinField, useChromatinStore } from '../../state/useChromatinStore'
import { useViewStore } from '../../state/useViewStore'
import { ScaleBar } from './ScaleBar'
import { SceneLabel } from './SceneLabel'

/** Commentary and controls for the levels of DNA packing, from the double helix to a mitotic chromosome. */
export function ChromatinPanel() {
  const { representation, state, set } = useChromatinStore()
  const setView = useViewStore((store) => store.setView)
  const source = useStructure(nucleosomeEntry.id)?.source
  // The zoom advances in the scene; redraw to follow it.
  const [, refresh] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 100)
    return () => clearInterval(timer)
  }, [])

  const level = levelAt(Math.exp(chromatinClock.target))
  // Labels belong to the level that is actually on screen, which lags the target while zooming.
  const shown = levelAt(chromatinField())
  const index = chromatin.levels.indexOf(level)
  const current = chromatin.states.find((candidate) => candidate.id === state)!
  const goTo = (to: number) => {
    const next = chromatin.levels[to]
    if (!next) return
    chromatinClock.target = Math.log(next.widthNm)
    refresh((n) => n + 1)
  }
  /** Leaves this view for the cell, where the reaction is. */
  const openReaction = (reactionId: string) => {
    setView('cell')
    goToReaction(reactionId)
  }
  // A mark or a bridge is only on screen in the state that has it.
  const hidden = (key: string) => shown.id === 'beads' && key === 'hp1' && state !== 'heterochromatin'

  return (
    <>
      <div className="label-layer">
        {Object.entries(shown.labels).map(
          ([key, text]) =>
            !hidden(key) && (
              <SceneLabel key={`${shown.id}:${key}`} at={`chromatin:${key}`}>
                {text}
              </SceneLabel>
            ),
        )}
      </div>
      <ScaleBar fieldNm={chromatinField()} />
      <section className="view-panel" aria-label="Chromosome packing">
        <h2>{level.name}</h2>
        <p className="study-kind">
          Level {index + 1} of {chromatin.levels.length} · {level.size}
        </p>
        <p className="view-intro">{level.description}</p>
        <div className="timeline">
          <button type="button" className="step-button" disabled={index === 0} onClick={() => goTo(index - 1)}>
            ← Unpack
          </button>
          <button type="button" className="step-button is-primary" disabled={index === chromatin.levels.length - 1} onClick={() => goTo(index + 1)}>
            Pack →
          </button>
          <span className="lab-note">{level.packing}</span>
        </div>

        {level.id === 'dna' && (
          <ul className="lab-legend">
            {chromatin.bases.map((base) => (
              <li key={base.id}>
                <span style={{ background: base.color } as CSSProperties} />
                {base.name} ({base.id})
              </li>
            ))}
          </ul>
        )}

        {level.id === 'nucleosome' && (
          <div className="lab-group">
            <div className="lab-choices" role="group" aria-label="How the histones are drawn">
              <button type="button" className={representation === 'atoms' ? 'is-on' : ''} onClick={() => set({ representation: 'atoms' })}>
                All atoms
              </button>
              <button type="button" className={representation === 'backbone' ? 'is-on' : ''} onClick={() => set({ representation: 'backbone' })}>
                Histone backbones
              </button>
            </div>
            <ul className="lab-legend">
              {nucleosomeEntry.chains.map(({ label, color }) => (
                <li key={label}>
                  <span style={{ background: color } as CSSProperties} />
                  {label}
                </li>
              ))}
            </ul>
            <ul className="lab-points">
              {nucleosomeEntry.lookFor.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            {source && (
              <p className="lab-note">
                <a href={source.url} target="_blank" rel="noreferrer">
                  PDB {nucleosomeEntry.id}
                </a>
                : {source.method}
                {source.resolutionAngstrom && `, ${source.resolutionAngstrom} Å`}. {source.journal} ({source.year}).
              </p>
            )}
          </div>
        )}

        {level.id === 'beads' && (
          <div className="lab-group">
            <h3>Open or closed</h3>
            <div className="lab-choices" role="group" aria-label="State of the chromatin">
              {chromatin.states.map((entry) => (
                <button key={entry.id} type="button" className={entry.id === state ? 'is-on' : ''} aria-pressed={entry.id === state} onClick={() => set({ state: entry.id })}>
                  {entry.name}
                </button>
              ))}
            </div>
            <p className="view-intro">{current.summary}</p>
            <ul className="lab-points">
              {current.traits.map((trait) => (
                <li key={trait}>{trait}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="lab-group">
          <h3>What holds it together</h3>
          <p className="view-intro">{level.heldBy}</p>
          {level.reactions.map((reactionId) => (
            <button key={reactionId} type="button" className="text-button" onClick={() => openReaction(reactionId)}>
              {atlas.reactionById.get(reactionId)!.name} →
            </button>
          ))}
        </div>

        <div className="study-list">
          {chromatin.levels.map((entry, i) => (
            <button key={entry.id} type="button" className={entry.id === level.id ? 'study-row is-on' : 'study-row'} onClick={() => goTo(i)}>
              <strong>{entry.name}</strong>
              <span>{entry.size}</span>
            </button>
          ))}
        </div>

        <div className="lab-group">
          <h3>The packing problem</h3>
          <ul className="lab-points">
            {chromatin.problem.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
        <p className="lab-note">Scroll to zoom, drag to turn. {chromatin.note}</p>
      </section>
    </>
  )
}

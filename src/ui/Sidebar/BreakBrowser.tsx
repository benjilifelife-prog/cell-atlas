import { atlas } from '../../data/loader'
import { type Perturbation, study } from '../../data/study'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useActivePerturbation, useStudyStore } from '../../state/useStudyStore'
import { StopList } from '../StopList'

const KIND_NAME = { toxin: 'Toxin', drug: 'Drug', disease: 'Inherited disease' }

function ChipRow({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd className="chips">
        {items.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </dd>
    </div>
  )
}

function PerturbationRow({ perturbation }: { perturbation: Perturbation }) {
  const setPerturbation = useStudyStore((state) => state.setPerturbation)
  const clearFocus = useAtlasStore((state) => state.clearFocus)
  const target = atlas.reactionById.get(perturbation.targets[0].reactionId)!

  return (
    <button
      type="button"
      className="study-row"
      onClick={() => {
        setPerturbation(perturbation.id)
        // Step back to the whole cell, where the organelles it affects light up.
        clearFocus()
      }}
    >
      <strong>{perturbation.name}</strong>
      <span>
        {perturbation.targets[0].effect === 'blocks' ? 'Blocks' : 'Disrupts'} {target.name}
      </span>
    </button>
  )
}

/** The applied toxin, drug or disease: what it hits, what follows, and what piles up or runs short. */
function PerturbationCard({ perturbation }: { perturbation: Perturbation }) {
  const setPerturbation = useStudyStore((state) => state.setPerturbation)
  const { gene, inheritance, omimId } = perturbation

  return (
    <div className="study-card">
      <button type="button" className="back-link" onClick={() => setPerturbation(null)}>
        ← Restore the cell
      </button>
      <p className="study-kind">
        {KIND_NAME[perturbation.kind]}
        {gene && (
          <>
            {' '}
            · <em>{gene}</em>
          </>
        )}
        {inheritance && ` · ${inheritance.toLowerCase()}`}
      </p>
      <h2>{perturbation.name}</h2>
      <p>{perturbation.mechanism}</p>
      <h3>What follows</h3>
      <StopList stops={perturbation.cascade} />
      <dl className="details">
        <ChipRow label="Builds up" items={perturbation.accumulates} />
        <ChipRow label="Runs short" items={perturbation.depleted} />
      </dl>
      {perturbation.note && <p className="study-note">{perturbation.note}</p>}
      <p className="sources">
        {omimId && (
          <a href={`https://omim.org/entry/${omimId}`} target="_blank" rel="noreferrer">
            OMIM {omimId}
          </a>
        )}
        <span className={perturbation.verified ? 'verification is-verified' : 'verification'}>
          {perturbation.verified ? 'Verified' : 'Not yet verified'}
        </span>
      </p>
    </div>
  )
}

/**
 * "Break it": apply a toxin, a drug or an inherited disease. The step it hits turns red,
 * the organelles caught up in the consequences glow, and the consequences are listed in order.
 */
export function BreakBrowser() {
  const active = useActivePerturbation()
  if (active) return <PerturbationCard perturbation={active} />

  const agents = study.perturbations.filter((perturbation) => perturbation.kind !== 'disease')
  const diseases = study.perturbations.filter((perturbation) => perturbation.kind === 'disease')
  return (
    <div className="study-list">
      <h3>Toxins and drugs</h3>
      {agents.map((perturbation) => (
        <PerturbationRow key={perturbation.id} perturbation={perturbation} />
      ))}
      <h3>Inherited diseases</h3>
      {diseases.map((perturbation) => (
        <PerturbationRow key={perturbation.id} perturbation={perturbation} />
      ))}
    </div>
  )
}

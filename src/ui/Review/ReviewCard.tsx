import type { Evidence, Fact, ReviewItem } from '../../data/review'
import { hasLocalServer } from '../../lib/hosting'
import { reviewKey } from '../../data/review'
import { goToReaction, goToStructure, visitStop } from '../../scene/navigation'
import { study } from '../../data/study'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useReviewStore } from '../../state/useReviewStore'
import { useStudyStore } from '../../state/useStudyStore'
import { useViewStore } from '../../state/useViewStore'

/** Takes the reader to the entry in the atlas itself, where there is such a place. */
function show(item: ReviewItem) {
  if (item.kind === 'reaction') return goToReaction(item.id)
  if (item.kind === 'perturbation') {
    useStudyStore.getState().setPerturbation(item.id)
    return useAtlasStore.getState().clearFocus()
  }
  if (item.kind === 'journey') {
    useStudyStore.getState().setJourney({ id: item.id, index: 0 })
    return visitStop(study.journeyById.get(item.id)!.stops[0])
  }
  if (item.kind === 'structure') {
    goToStructure(item.id)
    // A structure shown in a view of its own would be hidden behind the review screen.
    if (useViewStore.getState().view !== 'cell') useReviewStore.getState().setOpen(false)
    return
  }
  if (item.kind === 'lecture') {
    useReviewStore.getState().setOpen(false)
    return useStudyStore.getState().setMode('course')
  }
  useViewStore.getState().setView('em')
}

function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="review-facts">
      {facts.map((fact, i) => (
        <div key={i}>
          <dt>{fact.label}</dt>
          <dd>
            {fact.value}
            {fact.links?.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}

const MARK = { true: '✓', false: '✗', null: '–' }

/** What the databases returned for this entry, beside the automatic comparisons with the atlas. */
function EvidenceBlock({ evidence, fetchedOn }: { evidence: Evidence; fetchedOn: string }) {
  const { uniprot, rhea, kegg, reactome } = evidence
  const said: Fact[] = []
  if (uniprot?.proteinName) {
    said.push({ label: `UniProt ${uniprot.accession}`, value: [uniprot.proteinName, uniprot.gene && `gene ${uniprot.gene}`, uniprot.ec?.length ? `EC ${uniprot.ec.join(', ')}` : ''].filter(Boolean).join(' · ') })
    if (uniprot.locations?.length) said.push({ label: 'UniProt location', value: uniprot.locations.join('; ') })
    for (const activity of uniprot.activities?.slice(0, 3) ?? []) {
      said.push({ label: `UniProt catalytic activity${activity.rhea.length ? ` (${activity.rhea.join(', ')})` : ''}`, value: activity.reaction })
    }
  }
  if (uniprot?.diseases?.length) {
    said.push({ label: `UniProt diseases for ${uniprot.gene}`, value: uniprot.diseases.map((d) => `${d.name}${d.mim ? ` (OMIM ${d.mim})` : ''}`).join('; ') })
  }
  if (rhea) said.push({ label: rhea.id, value: rhea.equation })
  if (kegg) said.push({ label: `KEGG ${kegg.id}`, value: `${kegg.definition}${kegg.enzymes.length ? ` · EC ${kegg.enzymes.join(', ')}` : ''}` })
  if (reactome) said.push({ label: `Reactome ${reactome.id}`, value: `${reactome.name}${reactome.compartments.length ? ` · in ${reactome.compartments.join(', ')}` : ''}` })

  return (
    <>
      {said.length > 0 && (
        <>
          <h4>What the databases say (fetched {fetchedOn})</h4>
          <FactList facts={said} />
        </>
      )}
      {evidence.checks.length > 0 && (
        <>
          <h4>Automatic comparisons</h4>
          <ul className="review-checks">
            {evidence.checks.map((check) => (
              <li key={check.label} className={check.ok === false ? 'is-off' : check.ok === null ? 'is-unknown' : ''}>
                <span aria-hidden="true">{MARK[String(check.ok) as keyof typeof MARK]}</span>
                <span>
                  {check.label}
                  <em>{check.detail}</em>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

interface ReviewCardProps {
  item: ReviewItem
  evidence: Evidence | undefined
  fetchedOn: string | undefined
}

/** One entry laid out for checking: its claims and sources, the databases' side, the gaps, and the button. */
export function ReviewCard({ item, evidence, fetchedOn }: ReviewCardProps) {
  const saving = useReviewStore((state) => state.saving === reviewKey(item))
  const mark = useReviewStore((state) => state.mark)
  const verified = item.entry.verified

  return (
    <div className="review-card">
      <h4>What the atlas says</h4>
      <FactList facts={item.facts} />
      {evidence && fetchedOn && <EvidenceBlock evidence={evidence} fetchedOn={fetchedOn} />}
      {item.missing.length > 0 && (
        <>
          <h4>Left empty</h4>
          <FactList facts={item.missing} />
        </>
      )}
      {item.notes.length > 0 && (
        <>
          <h4>Notes made when this was written</h4>
          <ul className="lab-points">
            {item.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </>
      )}
      <p className="lab-note">
        {hasLocalServer ? (
          <>
            To correct anything, edit <code>{item.file}</code> (entry <code>{item.id}</code>); the page reloads when you save.
          </>
        ) : (
          <>
            This entry is in <code>{item.file}</code>. Entries are corrected and marked as verified in a local copy of the atlas, not in this online one.
          </>
        )}
      </p>
      <div className="review-actions">
        <button type="button" className="step-button" onClick={() => show(item)}>
          Show in the atlas
        </button>
        {hasLocalServer && (
          <button type="button" className={verified ? 'step-button' : 'step-button is-primary'} disabled={saving} onClick={() => void mark(item, !verified)}>
            {saving ? 'Saving…' : verified ? 'Mark as not verified' : 'I have checked this: mark verified'}
          </button>
        )}
      </div>
    </div>
  )
}

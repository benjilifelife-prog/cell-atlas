import { useEffect, useMemo, useState } from 'react'
import { hasLocalServer } from '../../lib/hosting'
import { type EvidenceFile, evidenceFor, loadEvidence, reviewItems, reviewKey } from '../../data/review'
import { useReviewStore } from '../../state/useReviewStore'
import { ReviewCard } from './ReviewCard'

// The groups in the order their entries are listed, each once.
const groups = [...new Map(reviewItems.map((item) => [item.group.id, item.group])).values()]

/**
 * Stands in place of the sidebar while the data is being checked. Lists every entry that
 * carries a "verified" flag; opening one shows its claims beside what the databases say,
 * and a button writes the flag to the data file.
 */
export function ReviewPanel() {
  const { group, hideVerified, expanded, error, set, setOpen } = useReviewStore()
  useReviewStore((state) => state.version)
  const [evidence, setEvidence] = useState<EvidenceFile>()
  useEffect(() => {
    let current = true
    void loadEvidence().then((file) => current && setEvidence(file))
    return () => {
      current = false
    }
  }, [])

  const done = reviewItems.filter((item) => item.entry.verified).length
  const listed = useMemo(
    () => reviewItems.filter((item) => (group === 'all' || item.group.id === group) && !(hideVerified && item.entry.verified)),
    // The list depends on flags that change in place, hence `done`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [group, hideVerified, done],
  )
  /** How many automatic comparisons disagree for an entry. */
  const disagreements = (key: string) => {
    const item = reviewItems.find((candidate) => reviewKey(candidate) === key)!
    return evidence ? (evidenceFor(evidence, item)?.checks.filter((check) => check.ok === false).length ?? 0) : 0
  }

  return (
    <aside className="review-panel" aria-label="Review the data">
      <header>
        <div className="review-title">
          <h2>Review the data</h2>
          <button type="button" className="icon-button" aria-label="Close review" title="Back to the sidebar" onClick={() => setOpen(false)}>
            ×
          </button>
        </div>
        <div className="review-progress" role="progressbar" aria-valuemin={0} aria-valuemax={reviewItems.length} aria-valuenow={done}>
          <span style={{ width: `${(done / reviewItems.length) * 100}%` }} />
        </div>
        <p className="lab-note">
          {done} of {reviewItems.length} entries verified. Open an entry and compare what the atlas says with its sources{hasLocalServer ? ', correct the data file if needed, then mark it' : ''}.
          The automatic comparisons only show whether identifiers agree with the databases; they do not check the explanations.
        </p>
        <div className="review-filters">
          <label className="filter">
            <span>Show</span>
            <select value={group} onChange={(event) => set({ group: event.target.value, expanded: null })}>
              <option value="all">Everything ({reviewItems.length})</option>
              {groups.map(({ id, name }) => {
                const inGroup = reviewItems.filter((item) => item.group.id === id)
                return (
                  <option key={id} value={id}>
                    {name} ({inGroup.filter((item) => item.entry.verified).length}/{inGroup.length})
                  </option>
                )
              })}
            </select>
          </label>
          <label className="toolbar-toggle">
            <input type="checkbox" checked={hideVerified} onChange={(event) => set({ hideVerified: event.target.checked })} />
            Hide verified
          </label>
        </div>
        {error && <p className="tutor-problem">{error}</p>}
      </header>

      <div className="review-list">
        {listed.length === 0 && <p className="empty-note">Nothing left to check here.</p>}
        {listed.map((item) => {
          const key = reviewKey(item)
          const open = expanded === key
          const off = disagreements(key)
          return (
            <section key={key} className={item.entry.verified ? 'review-item is-verified' : 'review-item'}>
              <button type="button" className="review-row" aria-expanded={open} onClick={() => set({ expanded: open ? null : key })}>
                <span className="review-state" aria-hidden="true">
                  {item.entry.verified ? '✓' : ''}
                </span>
                <span className="review-name">{item.title}</span>
                {off > 0 && (
                  <span className="review-flag" title="Automatic comparisons that disagree with the databases">
                    {off} to look at
                  </span>
                )}
                {item.missing.length > 0 && <span className="review-gap">{item.missing.length} empty</span>}
                {group === 'all' && <span className="review-group">{item.group.name}</span>}
              </button>
              {open && <ReviewCard item={item} evidence={evidence && evidenceFor(evidence, item)} fetchedOn={evidence?.fetchedOn} />}
            </section>
          )
        })}
      </div>
    </aside>
  )
}

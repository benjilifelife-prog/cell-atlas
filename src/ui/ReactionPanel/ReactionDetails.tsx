import type { ReactNode } from 'react'
import type { Reaction } from '../../data/schema'
import { useReviewStore } from '../../state/useReviewStore'

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

function ChipList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd className="chips">
        {items.length > 0 ? items.map((item) => <span key={item}>{item}</span>) : <em>None listed</em>}
      </dd>
    </div>
  )
}

export function EnzymeCard({ enzyme }: { enzyme: Reaction['enzyme'] }) {
  return (
    <section className="enzyme-card">
      <h3>Enzyme</h3>
      <p className="enzyme-name">{enzyme.name}</p>
      <dl className="enzyme-ids">
        <div>
          <dt>Gene</dt>
          <dd>{enzyme.gene ?? '—'}</dd>
        </div>
        <div>
          <dt>UniProt</dt>
          <dd>
            {enzyme.uniprotId ? (
              <ExternalLink href={`https://www.uniprot.org/uniprotkb/${enzyme.uniprotId}`}>{enzyme.uniprotId}</ExternalLink>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt>EC</dt>
          <dd>
            {enzyme.ecNumber ? (
              <ExternalLink href={`https://enzyme.expasy.org/EC/${enzyme.ecNumber}`}>{enzyme.ecNumber}</ExternalLink>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
      {enzyme.note && <p className="enzyme-note">{enzyme.note}</p>}
    </section>
  )
}

export function Participants({ reaction }: { reaction: Reaction }) {
  return (
    <dl className="details">
      <ChipList label="Substrates" items={reaction.substrates} />
      <ChipList label="Products" items={reaction.products} />
      <ChipList label="Cofactors" items={reaction.cofactors} />
      <div className="detail-row">
        <dt>Regulators</dt>
        <dd className="chips">
          {reaction.regulators.length > 0 ? (
            reaction.regulators.map(({ name, effect }) => (
              <span key={name} className={`is-${effect}`} title={effect}>
                {effect === 'activator' ? '+' : '−'} {name}
              </span>
            ))
          ) : (
            <em>None listed</em>
          )}
        </dd>
      </div>
    </dl>
  )
}

export function SourceLinks({ reaction }: { reaction: Reaction }) {
  // Redraw when the review screen changes a flag.
  useReviewStore((state) => state.version)
  const { reactomeId, rheaId, keggId } = reaction.sources
  const links = [
    reactomeId && { label: `Reactome ${reactomeId}`, href: `https://reactome.org/content/detail/${reactomeId}` },
    rheaId && { label: rheaId, href: `https://www.rhea-db.org/rhea/${rheaId.replace('RHEA:', '')}` },
    keggId && { label: `KEGG ${keggId}`, href: `https://www.kegg.jp/entry/${keggId}` },
  ].filter((link) => !!link)

  return (
    <footer className="sources">
      <span className={reaction.verified ? 'verification is-verified' : 'verification'}>
        {reaction.verified ? 'Verified' : 'Not yet verified'}
      </span>
      {links.map(({ label, href }) => (
        <ExternalLink key={href} href={href}>
          {label}
        </ExternalLink>
      ))}
    </footer>
  )
}

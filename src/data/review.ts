import notesMarkdown from '@data/NEEDS_REVIEW.md?raw'
import { course } from './course'
import { emCell } from './em'
import { atlas } from './loader'
import type { Reaction } from './schema'
import { structureIndex } from './structures'
import { type Perturbation, type Stop, study } from './study'

// Everything in /data that carries a "verified" flag, laid out for checking by hand:
// what the atlas claims, where to check it, what is missing, and the notes that were
// written about it in NEEDS_REVIEW.md.

export type ReviewKind = 'reaction' | 'perturbation' | 'journey' | 'structure' | 'em' | 'lecture'

export interface Link {
  label: string
  url: string
}

/** One claim to check, with the places to check it. */
export interface Fact {
  label: string
  value: string
  links?: Link[]
}

export interface ReviewItem {
  kind: ReviewKind
  id: string
  title: string
  /** What the lists are grouped and filtered by: a pathway, or a kind of entry. */
  group: { id: string; name: string }
  /** The file to edit if something is wrong. */
  file: string
  /** The entry itself. Its flag is updated in place when it is marked. */
  entry: { verified: boolean }
  facts: Fact[]
  /** Identifiers the atlas left empty, with a search to help fill them. */
  missing: Fact[]
  notes: string[]
}

const q = encodeURIComponent
const isCompleteEc = (ec: string) => /^\d+\.\d+\.\d+\.\d+$/.test(ec)

/** The lines of NEEDS_REVIEW.md that mention each id: table rows and list items. */
function notesById(markdown: string, known: Set<string>): Map<string, string[]> {
  const blocks: string[] = []
  for (const line of markdown.split('\n')) {
    if (line.startsWith('|') && !/^\|\s*-/.test(line)) blocks.push(line)
    else if (line.startsWith('- ')) blocks.push(line.slice(2))
    // An indented line continues the list item above it.
    else if (/^\s{2,}\S/.test(line) && blocks.length > 0 && !blocks.at(-1)!.startsWith('|')) blocks[blocks.length - 1] += ` ${line.trim()}`
  }
  const notes = new Map<string, string[]>()
  for (const block of blocks) {
    const row = block.startsWith('|')
    const cells = row ? block.split('|').slice(1, -1).map((cell) => cell.trim()) : [block]
    // In a table the first cell names the entries; in a list item they can be anywhere.
    const ids = [...(row ? cells[0] : block).matchAll(/`([^`]+)`/g)].map((match) => match[1]).filter((id) => known.has(id))
    if (ids.length === 0) continue
    const text = (row ? cells.slice(1).filter(Boolean).join('. ') : block).replace(/\*\*/g, '').replace(/`/g, '')
    if (!text) continue
    for (const id of ids) notes.set(id, [...(notes.get(id) ?? []), text])
  }
  return notes
}

const stopText = (stops: Stop[]): Fact[] =>
  stops.map((stop, i) => ({
    label: `Step ${i + 1}: ${stop.reactionId ? atlas.reactionById.get(stop.reactionId)!.name : atlas.organelleById.get(stop.organelle!)!.name}`,
    value: stop.text,
  }))

function reactionItem(reaction: Reaction, notes: string[]): ReviewItem {
  const { enzyme, sources } = reaction
  const pathway = atlas.pathwayById.get(reaction.pathway)!
  const organelle = atlas.organelleById.get(reaction.organelle)!
  const subCompartment = organelle.subCompartments.find((sub) => sub.id === reaction.subCompartment)!
  const uniprot = enzyme.uniprotId ? `https://www.uniprot.org/uniprotkb/${enzyme.uniprotId}/entry` : undefined

  const equationLinks: Link[] = []
  if (sources.rheaId) equationLinks.push({ label: sources.rheaId, url: `https://www.rhea-db.org/rhea/${sources.rheaId.replace('RHEA:', '')}` })
  if (sources.keggId) equationLinks.push({ label: `KEGG ${sources.keggId}`, url: `https://www.kegg.jp/entry/${sources.keggId}` })
  if (sources.reactomeId) equationLinks.push({ label: `Reactome ${sources.reactomeId}`, url: `https://reactome.org/content/detail/${sources.reactomeId}` })

  const enzymeLinks: Link[] = []
  if (uniprot) enzymeLinks.push({ label: `UniProt ${enzyme.uniprotId}`, url: uniprot })
  if (enzyme.ecNumber && isCompleteEc(enzyme.ecNumber)) enzymeLinks.push({ label: `EC ${enzyme.ecNumber}`, url: `https://enzyme.expasy.org/EC/${enzyme.ecNumber}` })

  const facts: Fact[] = [
    { label: 'Equation', value: reaction.equation, links: equationLinks },
    {
      label: 'Enzyme',
      value: [enzyme.name, enzyme.gene && `gene ${enzyme.gene}`, enzyme.ecNumber && `EC ${enzyme.ecNumber}`].filter(Boolean).join(' · '),
      links: enzymeLinks,
    },
    {
      label: 'Location',
      value: organelle.name === subCompartment.name ? organelle.name : `${organelle.name} · ${subCompartment.name}`,
      links: uniprot ? [{ label: 'UniProt subcellular location', url: `${uniprot}#subcellular_location` }] : [],
    },
    { label: 'Pathway and step', value: `${pathway.name}, step ${pathway.steps.indexOf(reaction.id) + 1} of ${pathway.steps.length}` },
  ]
  if (enzyme.note) facts.push({ label: 'Note on the enzyme', value: enzyme.note })
  if (reaction.cofactors.length > 0) facts.push({ label: 'Cofactors', value: reaction.cofactors.join(', ') })
  for (const regulator of reaction.regulators) facts.push({ label: regulator.effect === 'activator' ? 'Activator' : 'Inhibitor', value: regulator.name })
  if (reaction.transport) {
    const side = (end: { organelle: string }) => atlas.organelleById.get(end.organelle)!.name
    facts.push({ label: 'Transports between', value: `${side(reaction.transport.from)} and ${side(reaction.transport.to)}` })
  }
  facts.push({ label: 'Summary', value: reaction.summary })

  const name = q(reaction.name)
  const missing: Fact[] = []
  const gap = (label: string, link: Link) => missing.push({ label, value: 'Not filled in.', links: [link] })
  if (!enzyme.uniprotId && enzyme.gene) {
    gap('UniProt accession', { label: 'Search UniProt', url: `https://www.uniprot.org/uniprotkb?query=${q(`gene:${enzyme.gene} AND organism_id:9606 AND reviewed:true`)}` })
  }
  if (!enzyme.ecNumber) gap('EC number', { label: 'Search ENZYME', url: `https://enzyme.expasy.org/cgi-bin/enzyme/enzyme-search-de?${name}` })
  if (!sources.rheaId) gap('Rhea reaction', { label: 'Search Rhea', url: `https://www.rhea-db.org/rhea?query=${q(enzyme.gene ?? reaction.name)}` })
  if (!sources.keggId) gap('KEGG reaction', { label: 'Search KEGG', url: `https://www.genome.jp/dbget-bin/www_bfind_sub?mode=bfind&max_hit=100&dbkey=reaction&keywords=${name}` })
  if (!sources.reactomeId) gap('Reactome reaction', { label: 'Search Reactome', url: `https://reactome.org/content/query?q=${name}&species=Homo+sapiens&types=Reaction` })

  return { kind: 'reaction', id: reaction.id, title: reaction.name, group: pathway, file: `data/reactions/${pathway.id}.json`, entry: reaction, facts, missing, notes }
}

function perturbationItem(perturbation: Perturbation, notes: string[]): ReviewItem {
  const disease = perturbation.kind === 'disease'
  const facts: Fact[] = [
    {
      label: 'Acts on',
      value: perturbation.targets.map((target) => `${atlas.reactionById.get(target.reactionId)!.name} (${target.effect})`).join(', '),
    },
    { label: 'Mechanism', value: perturbation.mechanism },
  ]
  if (disease) {
    facts.unshift({
      label: 'Gene and inheritance',
      value: [perturbation.gene, perturbation.inheritance].filter(Boolean).join(' · '),
      links: perturbation.omimId ? [{ label: `OMIM ${perturbation.omimId}`, url: `https://omim.org/entry/${perturbation.omimId}` }] : [],
    })
  }
  facts.push(...stopText(perturbation.cascade))
  if (perturbation.accumulates.length > 0) facts.push({ label: 'Builds up', value: perturbation.accumulates.join(', ') })
  if (perturbation.depleted.length > 0) facts.push({ label: 'Runs short', value: perturbation.depleted.join(', ') })
  if (perturbation.note) facts.push({ label: 'Note', value: perturbation.note })
  const missing: Fact[] = disease && !perturbation.omimId ? [{ label: 'OMIM number', value: 'Not filled in.', links: [{ label: 'Search OMIM', url: `https://omim.org/search?search=${q(perturbation.name)}` }] }] : []
  const group = disease ? { id: 'diseases', name: 'Inherited diseases' } : { id: 'toxins', name: 'Toxins and drugs' }
  return { kind: 'perturbation', id: perturbation.id, title: perturbation.name, group, file: 'data/perturbations.json', entry: perturbation, facts, missing, notes }
}

function buildItems(): ReviewItem[] {
  const known = new Set([...atlas.reactions.map((reaction) => reaction.id), ...study.perturbations.map((p) => p.id), ...study.journeys.map((j) => j.id)])
  const notes = notesById(notesMarkdown, known)
  const of = (id: string) => notes.get(id) ?? []
  const journeys = { id: 'journeys', name: 'Journeys' }
  const structures = { id: 'structures', name: 'Protein structures' }

  return [
    // In pathway order, as everywhere else in the atlas.
    ...atlas.pathways.flatMap((pathway) => pathway.steps.map((step) => reactionItem(atlas.reactionById.get(step)!, of(step)))),
    ...study.perturbations.map((perturbation) => perturbationItem(perturbation, of(perturbation.id))),
    ...study.journeys.map(
      (journey): ReviewItem => ({
        kind: 'journey',
        id: journey.id,
        title: journey.name,
        group: journeys,
        file: 'data/journeys.json',
        entry: journey,
        facts: [{ label: 'Description', value: journey.description }, ...stopText(journey.stops)],
        missing: [],
        notes: of(journey.id),
      }),
    ),
    ...structureIndex.structures.map(
      (entry): ReviewItem => ({
        kind: 'structure',
        id: entry.id,
        title: `${entry.name} (PDB ${entry.id})`,
        group: structures,
        file: 'data/structures.json',
        entry,
        facts: [
          { label: 'Summary', value: entry.summary, links: [{ label: `RCSB ${entry.id}`, url: `https://www.rcsb.org/structure/${entry.id}` }] },
          ...entry.lookFor.map((point, i) => ({ label: `Point ${i + 1}`, value: point })),
          { label: 'Chains', value: entry.chains.map((group) => `${group.label}: ${group.ids.join(', ')}`).join(' · ') },
        ],
        missing: [],
        notes: [],
      }),
    ),
    ...course.lectures.map(
      (lecture): ReviewItem => ({
        kind: 'lecture',
        id: lecture.id,
        title: `Lecture ${lecture.number}: ${lecture.name}`,
        group: { id: 'course', name: 'Course lectures' },
        file: 'data/course.json',
        entry: lecture,
        facts: [
          { label: 'Summary', value: lecture.summary },
          ...lecture.objectives.map((objective) => ({ label: `Objective: ${objective.text}`, value: objective.answer })),
          ...lecture.questions.map((question) => ({
            label: `Question: ${question.prompt}`,
            value: `${question.options[question.answer]}. ${question.explanation}`,
          })),
        ],
        missing: [],
        notes: [],
      }),
    ),
    {
      kind: 'em',
      id: 'em',
      title: emCell.name,
      group: { id: 'em', name: 'Real cell' },
      file: 'data/em.json',
      entry: emCell,
      facts: [
        { label: 'Summary', value: emCell.summary, links: emCell.links },
        { label: 'Sample', value: emCell.sample },
        { label: 'Credits', value: emCell.credits },
        { label: 'Micrograph caption', value: emCell.micrograph },
        ...emCell.caveats.map((caveat, i) => ({ label: `Caveat ${i + 1}`, value: caveat })),
      ],
      missing: [],
      notes: [],
    },
  ]
}

export const reviewItems = buildItems()
export const reviewKey = (item: Pick<ReviewItem, 'kind' | 'id'>) => `${item.kind}:${item.id}`

/** What a database returned for an entry, and how it compares with the atlas. */
export interface Evidence {
  checks: { label: string; ok: boolean | null; detail: string }[]
  uniprot?: {
    accession: string
    proteinName?: string | null
    gene?: string | null
    ec?: string[]
    locations?: string[]
    activities?: { reaction: string; rhea: string[]; ec: string | null }[]
    diseases?: { name: string | null; acronym: string | null; mim: number | null }[]
  } | null
  rhea?: { id: string; equation: string }
  kegg?: { id: string; name: string; definition: string; enzymes: string[] }
  reactome?: { id: string; name: string; species: string; compartments: string[]; kind: string }
}

export interface EvidenceFile {
  fetchedOn: string
  note: string
  reactions: Record<string, Evidence>
  perturbations: Record<string, Evidence>
}

let evidence: Promise<EvidenceFile> | undefined

/** The databases' side of the comparison, gathered by tools/fetch_review_evidence.py. Loaded when the review screen first opens. */
export function loadEvidence(): Promise<EvidenceFile> {
  evidence ??= import('@data/review/evidence.json').then((module) => module.default as unknown as EvidenceFile)
  return evidence
}

export const evidenceFor = (file: EvidenceFile, item: ReviewItem): Evidence | undefined =>
  item.kind === 'reaction' ? file.reactions[item.id] : item.kind === 'perturbation' ? file.perturbations[item.id] : undefined

import evidence from '@data/review/evidence.json'
import { describe, expect, it } from 'vitest'
import { atlas } from './loader'
import { reviewItems, reviewKey } from './review'
import { study } from './study'

describe('review list', () => {
  it('covers every entry that carries a verified flag, once each', () => {
    const keys = reviewItems.map(reviewKey)
    expect(new Set(keys).size).toBe(keys.length)
    expect(reviewItems.filter((item) => item.kind === 'reaction')).toHaveLength(atlas.reactions.length)
    expect(reviewItems.filter((item) => item.kind === 'perturbation')).toHaveLength(study.perturbations.length)
    expect(reviewItems.filter((item) => item.kind === 'journey')).toHaveLength(study.journeys.length)
  })

  it('points each reaction at the file it is kept in', () => {
    const item = reviewItems.find((candidate) => candidate.id === 'complex-iv')!
    expect(item.file).toBe('data/reactions/electron-transport.json')
    expect(item.entry).toBe(atlas.reactionById.get('complex-iv'))
  })

  it('lists an empty identifier as missing, with somewhere to look for it', () => {
    const dynein = reviewItems.find((candidate) => candidate.id === 'dynein')!
    expect(dynein.missing.map((fact) => fact.label)).toEqual(['EC number', 'Rhea reaction', 'KEGG reaction', 'Reactome reaction'])
    expect(dynein.missing.every((fact) => fact.links?.[0].url.startsWith('https://'))).toBe(true)
  })

  it('attaches the notes written about an entry in NEEDS_REVIEW.md', () => {
    const tubulin = reviewItems.find((candidate) => candidate.id === 'tubulin-gtp-hydrolysis')!
    expect(tubulin.notes.join(' ')).toContain('TUBA1B')
    const pompe = reviewItems.find((candidate) => candidate.id === 'pompe')!
    expect(pompe.notes.join(' ')).toContain('infantile-onset')
  })

  it('has database evidence for every reaction that cites a database', () => {
    for (const reaction of atlas.reactions) {
      const record = (evidence.reactions as Record<string, { checks: unknown[] }>)[reaction.id]
      expect(record, reaction.id).toBeDefined()
      if (reaction.enzyme.uniprotId) expect(record.checks.length).toBeGreaterThan(0)
    }
  })
})

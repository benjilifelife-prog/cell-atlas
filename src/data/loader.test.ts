import { describe, expect, it } from 'vitest'
import { buildAtlas, type RawAtlas } from './atlas'
import { atlas, reactionsIn } from './loader'

describe('the data in /data', () => {
  it('loads and passes validation', () => {
    expect(atlas.reactions.length).toBeGreaterThan(0)
  })

  it('lists the mitochondrial reactions in pathway order', () => {
    const groups = reactionsIn('mitochondrion')
    const tca = groups.find((group) => group.pathwayId === 'tca-cycle')!
    expect(tca.reactions[0].id).toBe('citrate-synthase')
    expect(tca.reactions).toHaveLength(8)
  })
})

describe('buildAtlas', () => {
  const organelles = [
    { id: 'mitochondrion', name: 'Mitochondrion', description: 'x', subCompartments: [{ id: 'matrix', name: 'Matrix' }] },
  ]
  const pathways = [{ id: 'tca-cycle', name: 'TCA cycle', description: 'x', cyclic: true, steps: ['fumarase'] }]
  const fumarase = {
    id: 'fumarase',
    name: 'Fumarase',
    pathway: 'tca-cycle',
    organelle: 'mitochondrion',
    subCompartment: 'matrix',
    equation: 'Fumarate + H₂O ⇌ L-malate',
    enzyme: { name: 'Fumarate hydratase', gene: 'FH', uniprotId: 'P07954', ecNumber: '4.2.1.2' },
    substrates: ['Fumarate', 'H₂O'],
    products: ['L-Malate'],
    cofactors: [],
    regulators: [],
    summary: 'x',
    sources: { reactomeId: null, rheaId: 'RHEA:12460', keggId: null },
    verified: false,
  }
  const raw = (reaction: object, overrides: Partial<RawAtlas> = {}): RawAtlas => ({
    organelles,
    pathways,
    reactionFiles: { 'tca-cycle.json': [reaction] },
    ...overrides,
  })

  it('accepts a consistent data set', () => {
    expect(buildAtlas(raw(fumarase)).reactionById.get('fumarase')?.enzyme.gene).toBe('FH')
  })

  it('rejects a sub-compartment the organelle does not declare', () => {
    expect(() => buildAtlas(raw({ ...fumarase, subCompartment: 'cristae' }))).toThrow(/not a sub-compartment/)
  })

  it('rejects an ID that does not look like one from its database', () => {
    const bad = { ...fumarase, enzyme: { ...fumarase.enzyme, uniprotId: 'unknown' } }
    expect(() => buildAtlas(raw(bad))).toThrow(/enzyme.uniprotId/)
  })

  it('rejects a reaction missing from the steps of its pathway', () => {
    const orphan = { ...fumarase, id: 'aconitase' }
    expect(() => buildAtlas(raw(orphan))).toThrow(/must appear exactly once/)
  })

  it('rejects fields that are not part of the schema', () => {
    expect(() => buildAtlas(raw({ ...fumarase, notes: 'x' }))).toThrow(/Invalid atlas data/)
  })
})

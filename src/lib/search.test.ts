import { describe, expect, it } from 'vitest'
import { atlas } from '../data/loader'
import { searchReactions } from './search'

describe('searchReactions', () => {
  const search = (query: string, pathwayId: string | null = null, organelleId: string | null = null) =>
    searchReactions(atlas, { query, pathwayId, organelleId }).map((reaction) => reaction.id)

  it('returns everything, in pathway order, when nothing is set', () => {
    expect(search('')).toHaveLength(atlas.reactions.length)
    expect(search('')[0]).toBe('glucokinase')
  })

  it('finds a reaction by gene, by accession and by a participant written with plain digits', () => {
    expect(search('atp5f1b')).toEqual(['atp-synthase'])
    expect(search('P04040')).toEqual(['catalase'])
    expect(search('h2o2')).toEqual(['acyl-coa-oxidase', 'catalase'])
  })

  it('matches Greek letters spelled out', () => {
    expect(search('alpha-ketoglutarate dehydrogenase')).toContain('alpha-ketoglutarate-dehydrogenase')
  })

  it('requires every word and respects the filters', () => {
    expect(search('citrate synthase')).toContain('citrate-synthase')
    // Acetyl-CoA carboxylase matches through its regulator, citrate.
    expect(search('citrate', 'fatty-acid-synthesis')).toEqual(['citrate-carrier', 'atp-citrate-lyase', 'acetyl-coa-carboxylase'])
    // An organelle filter alone lists everything located there, whatever its pathway.
    expect(search('', null, 'lysosome')).toEqual(expect.arrayContaining(['v-atpase', 'cathepsin-d', 'mtorc1']))
    expect(search('', null, 'lysosome').every((id) => atlas.reactionById.get(id)!.organelle === 'lysosome')).toBe(true)
  })
})

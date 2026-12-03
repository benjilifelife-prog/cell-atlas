import { describe, expect, it } from 'vitest'
import { compartmentLinks } from './links'
import { atlas } from './loader'

const route = (pathwayId: string) =>
  compartmentLinks(atlas, pathwayId).map((link) => `${link.from.organelleId} -> ${link.to.organelleId}`)

describe('compartmentLinks', () => {
  it('finds both crossings of the urea cycle, including the return to the start', () => {
    const links = compartmentLinks(atlas, 'urea-cycle')
    expect(route('urea-cycle')).toEqual(['mitochondrion -> cytosol', 'cytosol -> mitochondrion'])
    expect(links[0].from.reactionId).toBe('ornithine-citrulline-carrier')
    expect(links[0].to.reactionId).toBe('argininosuccinate-synthetase')
    expect(links[1].to.reactionId).toBe('carbamoyl-phosphate-synthetase-1')
  })

  it('finds the two membrane crossings of the malate–aspartate shuttle', () => {
    expect(route('malate-aspartate-shuttle')).toEqual(['cytosol -> mitochondrion', 'mitochondrion -> cytosol'])
  })

  it('links a transporter to the compartment it delivers to when no later step does', () => {
    const links = compartmentLinks(atlas, 'electron-transport')
    expect(links).toHaveLength(1)
    expect(links[0].from.reactionId).toBe('adp-atp-translocase')
    expect(links[0].to).toEqual({ organelleId: 'cytosol' })
  })

  it('reports nothing for a pathway that stays in one organelle', () => {
    expect(route('glycolysis')).toEqual([])
  })
})

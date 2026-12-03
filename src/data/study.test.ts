import { describe, expect, it } from 'vitest'
import { atlas } from './loader'
import { buildStudy, organelleOf, study } from './study'

describe('study data', () => {
  it('loads, and every reference points at something in the atlas', () => {
    expect(study.perturbations.length).toBeGreaterThan(30)
    expect(study.journeys.length).toBeGreaterThan(5)
    expect(study.states.map((state) => state.id)).toEqual(['fed', 'fasted'])
  })

  it('starts every entry unverified, like the reactions', () => {
    expect(study.perturbations.every((perturbation) => !perturbation.verified)).toBe(true)
    expect(study.journeys.every((journey) => !journey.verified)).toBe(true)
  })

  it('rejects a perturbation that targets an unknown reaction', () => {
    const bad = [{ ...study.perturbations[0], targets: [{ reactionId: 'no-such-reaction', effect: 'blocks' }] }]
    expect(() => buildStudy({ perturbations: bad, journeys: [], states: { states: [], pathways: [], reactions: [] } }, atlas)).toThrow(
      /unknown reaction "no-such-reaction"/,
    )
  })

  it('finds what hits a reaction', () => {
    expect(study.perturbationsOf('complex-iv').map((perturbation) => perturbation.id)).toContain('cyanide')
  })

  it('gives a reaction its own flux entry before its pathway default', () => {
    const phosphorylase = atlas.reactionById.get('glycogen-phosphorylase')!
    const synthase = atlas.reactionById.get('glycogen-synthase')!
    expect(study.fluxOf(phosphorylase, 'fasted')?.flux).toBe('up')
    expect(study.fluxOf(synthase, 'fasted')?.flux).toBe('down')
    const enolase = atlas.reactionById.get('enolase')!
    expect(study.fluxOf(enolase, 'fed')?.flux).toBe('up')
  })

  it('places a stop in the organelle of its reaction', () => {
    expect(organelleOf({ reactionId: 'complex-iv', text: '' })).toBe('mitochondrion')
    expect(organelleOf({ organelle: 'golgi', text: '' })).toBe('golgi')
  })
})

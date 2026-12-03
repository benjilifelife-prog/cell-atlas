import { describe, expect, it } from 'vitest'
import { stageStart } from '../../data/mitosis'
import { CHROMOSOMES, mitosisAt, outlineRadius } from './mitosisModel'

describe('mitosis model', () => {
  it('lines every chromosome up on the equator at metaphase', () => {
    const state = mitosisAt(stageStart('anaphase') - 0.001, false)
    expect(state.chromatids).toHaveLength(CHROMOSOMES * 2)
    for (const chromatid of state.chromatids) expect(Math.abs(chromatid.position.x)).toBeLessThan(0.3)
    // Every kinetochore is attached, on top of the astral and interpolar microtubules.
    expect(state.microtubules.length).toBeGreaterThanOrEqual(CHROMOSOMES * 2 + 18)
  })

  it('sends sister chromatids to opposite poles in anaphase', () => {
    const state = mitosisAt(stageStart('telophase'), false)
    state.chromatids.forEach((chromatid, i) => {
      const side = i % 2 === 0 ? -1 : 1
      expect(chromatid.position.x * side).toBeGreaterThan(3)
    })
  })

  it('pinches the cell in two, with a nucleus in each daughter', () => {
    const state = mitosisAt(1, false)
    expect(state.furrowRadius).toBeLessThan(1.5)
    expect(outlineRadius(state, 0)).toBeLessThan(1.5)
    expect(state.nuclei[1].x).toBeGreaterThan(4)
    expect(state.daughterEnvelope).toBe(1)
  })

  it('leaves one cell with two nuclei when cytokinesis fails', () => {
    const state = mitosisAt(1, true)
    expect(state.separation).toBe(0)
    expect(outlineRadius(state, 0)).toBeCloseTo(7, 1)
    expect(state.nuclei[1].x - state.nuclei[0].x).toBeGreaterThan(4.6)
    expect(state.ring).toBe(0)
  })

  it('keeps the mother nucleus intact until prometaphase', () => {
    expect(mitosisAt(stageStart('prometaphase') - 0.001, false).envelope).toBe(1)
    expect(mitosisAt(stageStart('metaphase'), false).envelope).toBe(0)
  })
})

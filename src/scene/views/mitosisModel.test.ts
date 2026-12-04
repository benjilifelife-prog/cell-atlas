import { describe, expect, it } from 'vitest'
import { stageStart } from '../../data/mitosis'
import { CHROMOSOMES, mitosisAt, outlineRadius, timeLimit } from './mitosisModel'

describe('mitosis model', () => {
  it('lines every chromosome up on the equator at metaphase', () => {
    const state = mitosisAt(stageStart('anaphase') - 0.001)
    expect(state.chromatids).toHaveLength(CHROMOSOMES * 2)
    for (const chromatid of state.chromatids) expect(Math.abs(chromatid.position.x)).toBeLessThan(0.3)
    // Every kinetochore is attached, on top of the astral and interpolar microtubules.
    expect(state.microtubules.length).toBeGreaterThanOrEqual(CHROMOSOMES * 2 + 18)
  })

  it('sends sister chromatids to opposite poles in anaphase', () => {
    const state = mitosisAt(stageStart('telophase'))
    state.chromatids.forEach((chromatid, i) => {
      const side = i % 2 === 0 ? -1 : 1
      expect(chromatid.position.x * side).toBeGreaterThan(3)
    })
  })

  it('pinches the cell in two, with a nucleus in each daughter', () => {
    const state = mitosisAt(1)
    expect(state.furrowRadius).toBeLessThan(1.5)
    expect(outlineRadius(state, 0)).toBeLessThan(1.5)
    expect(state.nuclei[1].x).toBeGreaterThan(4)
    expect(state.daughterEnvelope).toBe(1)
  })

  it('leaves one cell with two nuclei when cytokinesis fails', () => {
    const state = mitosisAt(1, { fails: true })
    expect(state.separation).toBe(0)
    expect(outlineRadius(state, 0)).toBeCloseTo(7, 1)
    expect(state.nuclei[1].x - state.nuclei[0].x).toBeGreaterThan(4.6)
    expect(state.ring).toBe(0)
  })

  it('keeps the mother nucleus intact until prometaphase', () => {
    expect(mitosisAt(stageStart('prometaphase') - 0.001).envelope).toBe(1)
    expect(mitosisAt(stageStart('metaphase')).envelope).toBe(0)
  })
  it('has all three classes of spindle microtubule at metaphase, each kinetochore held from its own pole', () => {
    const state = mitosisAt(stageStart('anaphase') - 0.001)
    const count = (kind: string) => state.microtubules.filter((microtubule) => microtubule.kind === kind).length
    expect(count('kinetochore')).toBe(CHROMOSOMES * 2)
    expect(count('interpolar')).toBeGreaterThan(0)
    expect(count('astral')).toBeGreaterThan(0)
    expect(count('interphase')).toBe(0)
    for (const { minus, plus, kind } of state.microtubules) if (kind === 'kinetochore') expect(Math.sign(minus.x)).toBe(Math.sign(plus.x))
  })

  it('moves chromatids to the poles (anaphase A) and the poles apart (anaphase B)', () => {
    const before = mitosisAt(stageStart('anaphase'))
    const after = mitosisAt(stageStart('telophase'))
    const toPole = (state: typeof before) => state.chromatids[1].kinetochore.distanceTo(state.poles[1])
    expect(toPole(after)).toBeLessThan(toPole(before) / 2)
    expect(after.poles[1].x - after.poles[0].x).toBeGreaterThan(before.poles[1].x - before.poles[0].x + 2)
  })

  it('builds one aster, with no anaphase, when kinesin-5 is inhibited', () => {
    const options = { experiment: 'monopolar' as const }
    expect(timeLimit(options)).toBeLessThan(stageStart('anaphase'))
    const state = mitosisAt(1, options)
    expect(state.arrested).toBe(true)
    expect(state.poles[1].distanceTo(state.poles[0])).toBeLessThan(0.5)
    expect(state.microtubules.some((microtubule) => microtubule.kind === 'interpolar')).toBe(false)
    // Sisters are still together, and both are held from the same place.
    for (let i = 0; i < CHROMOSOMES; i++) expect(state.chromatids[i * 2].position.distanceTo(state.chromatids[i * 2 + 1].position)).toBeLessThan(0.5)
    expect(state.separation).toBe(0)
  })

  it('holds the cell in metaphase while one kinetochore has no microtubule', () => {
    const state = mitosisAt(1, { experiment: 'unattached' })
    expect(state.arrested).toBe(true)
    expect(state.unattached).toBeDefined()
    expect(state.microtubules.filter((microtubule) => microtubule.kind === 'kinetochore')).toHaveLength(CHROMOSOMES * 2 - 1)
    // The rest are lined up as usual, and none has separated.
    const aligned = state.chromatids.filter((chromatid) => Math.abs(chromatid.position.x) < 0.3)
    expect(aligned).toHaveLength(CHROMOSOMES * 2 - 2)
    expect(mitosisAt(1).arrested).toBe(false)
  })
})

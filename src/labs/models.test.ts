import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../scene/geometry/seededRandom'
import { createNetwork, freeMonomers, stepNetwork } from './actinModel'
import { effectOf, lab } from './labData'
import { createMicrotubule, stepMicrotubule } from './microtubuleModel'
import { createWalker, steppingRate, stepWalker } from './motorModel'

const DT = 1 / 60

/** Mean length of 40 microtubules after a minute, and how many catastrophes they had. */
function runMicrotubules(tubulin: number, drug: string | null = null, hydrolysis = 1) {
  const rng = mulberry32(1)
  const effect = effectOf(lab.microtubule.drugs, drug)
  const microtubules = Array.from({ length: 40 }, createMicrotubule)
  let catastrophes = 0
  for (let step = 0; step < 60 / DT; step++) {
    for (const mt of microtubules) {
      if (stepMicrotubule(mt, { tubulin, hydrolysis, effect }, DT, rng) === 'catastrophe') catastrophes++
    }
  }
  return { meanLength: microtubules.reduce((sum, mt) => sum + mt.length, 0) / microtubules.length, catastrophes }
}

describe('microtubule model', () => {
  it('grows longer microtubules, with fewer catastrophes, when there is more free tubulin', () => {
    const low = runMicrotubules(6)
    const high = runMicrotubules(18)
    expect(high.meanLength).toBeGreaterThan(low.meanLength)
    expect(high.catastrophes).toBeLessThan(low.catastrophes)
  })

  it('has more catastrophes when GTP is hydrolysed faster', () => {
    expect(runMicrotubules(11, null, 2).catastrophes).toBeGreaterThan(runMicrotubules(11, null, 0.5).catastrophes)
  })

  it('responds to drugs: nocodazole clears microtubules, paclitaxel keeps them', () => {
    expect(runMicrotubules(11, 'nocodazole').meanLength).toBeLessThan(3)
    expect(runMicrotubules(11, 'paclitaxel').meanLength).toBeGreaterThan(runMicrotubules(11).meanLength)
  })
})

/** How far the membrane has been pushed after 40 seconds. */
function runActin(regulators: Record<string, boolean>, drug: string | null = null) {
  const rng = mulberry32(2)
  const network = createNetwork()
  const effect = effectOf(lab.actin.drugs, drug)
  for (let step = 0; step < 40 / DT; step++) stepNetwork(network, { actin: 10, regulators, effect }, DT, rng)
  return network
}

describe('actin model', () => {
  const all = { arp23: true, capping: true, cofilin: true, profilin: true }

  it('advances the membrane and keeps recycling monomers', () => {
    const network = runActin(all)
    expect(network.edge).toBeGreaterThan(1)
    expect(freeMonomers(network)).toBeGreaterThan(0.1)
  })

  it('stalls when barbed ends are capped by cytochalasin', () => {
    expect(runActin(all, 'cytochalasin').edge).toBeLessThan(runActin(all).edge / 3)
  })

  it('runs out of monomers when phalloidin stops disassembly', () => {
    expect(freeMonomers(runActin(all, 'phalloidin'))).toBeLessThan(freeMonomers(runActin(all)))
  })
})

describe('motor model', () => {
  const kinesin = lab.motors.motors.find((motor) => motor.id === 'kinesin')!

  it('steps faster with more ATP, and not at all on the analogue', () => {
    expect(steppingRate(kinesin, 1000, false)).toBeGreaterThan(steppingRate(kinesin, 20, false))
    expect(steppingRate(kinesin, 1000, true)).toBe(0)
  })

  it('moves its cargo one 8 nm step per cycle, toward the plus end', () => {
    const walker = createWalker(kinesin, 0)
    const rng = mulberry32(3)
    let steps = 0
    for (let i = 0; i < 6000; i++) if (stepWalker(walker, kinesin, 1000, false, DT, rng)) steps++
    expect(steps).toBeGreaterThan(5)
    expect(walker.front).toBeCloseTo(steps * 0.17, 5)
  })
})

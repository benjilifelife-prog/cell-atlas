import type { Rng } from '../scene/geometry/seededRandom'
import { lab } from './labData'

// Dynamic instability as a small stochastic model. Lengths are in rows of tubulin (one
// row is one 8 nm layer of dimers). A growing microtubule keeps a cap of GTP-tubulin:
// subunit addition lengthens the cap, hydrolysis shortens it, and both are noisy. When
// the cap is used up the microtubule switches to shrinking (a catastrophe); a shrinking
// one can switch back (a rescue), more easily when free tubulin is plentiful.

const M = lab.microtubule.model

export interface Microtubule {
  length: number
  cap: number
  growing: boolean
  /** Seconds left before a microtubule that has vanished starts again. */
  wait: number
}

export interface MicrotubuleConditions {
  /** Free tubulin, µM. */
  tubulin: number
  /** GTP hydrolysis rate relative to normal. */
  hydrolysis: number
  /** Model changes from a drug: tubulinFactor, growthFactor, shrinkFactor, catastropheFactor. */
  effect: Record<string, number>
}

/** A fresh microtubule: a short seed at the centrosome, already capped. */
export const createMicrotubule = (): Microtubule => ({ length: M.seedLength, cap: 2, growing: true, wait: 0 })

// Standard normal sample (Box–Muller).
const gaussian = (rng: Rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())

/** Advances one microtubule by dt seconds. Reports a catastrophe or rescue if one happened. */
export function stepMicrotubule(
  mt: Microtubule,
  { tubulin, hydrolysis, effect }: MicrotubuleConditions,
  dt: number,
  rng: Rng,
): 'catastrophe' | 'rescue' | null {
  const free = tubulin * (effect.tubulinFactor ?? 1)
  const growth = Math.max(0, M.growthPerMicromolar * (free - M.criticalConcentration)) * (effect.growthFactor ?? 1)

  if (mt.wait > 0) {
    mt.wait -= dt
    return null
  }

  if (mt.growing) {
    const added = mt.length < M.maxLength ? growth * dt : 0
    mt.length += added
    mt.cap += added - M.hydrolysisRate * hydrolysis * dt + M.capNoise * Math.sqrt(dt) * gaussian(rng)
    mt.cap = Math.min(mt.cap, M.maxCap)
    if (mt.cap > 0) return null
    // The cap is gone. A stabilising drug can hold the lattice together anyway.
    if (rng() > (effect.catastropheFactor ?? 1)) {
      mt.cap = 0.5
      return null
    }
    mt.cap = 0
    mt.growing = false
    return 'catastrophe'
  }

  mt.length -= M.shrinkSpeed * (effect.shrinkFactor ?? 1) * dt
  if (mt.length <= 0) {
    // Gone completely: a new seed is nucleated after a delay that is shorter with more tubulin.
    mt.length = M.seedLength
    mt.cap = 2
    mt.growing = true
    mt.wait = (-Math.log(1 - rng()) * 8) / Math.max(free, 0.5)
    return null
  }
  if (rng() < M.rescuePerMicromolar * free * dt) {
    mt.growing = true
    mt.cap = 1.5
    return 'rescue'
  }
  return null
}

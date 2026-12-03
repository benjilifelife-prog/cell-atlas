import { Vector3 } from 'three'

export type Rng = () => number

/** Deterministic PRNG so the cell looks the same on every load. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomRange(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng()
}

export function randomUnitVector(rng: Rng): Vector3 {
  const y = rng() * 2 - 1
  const angle = rng() * Math.PI * 2
  const r = Math.sqrt(1 - y * y)
  return new Vector3(r * Math.cos(angle), y, r * Math.sin(angle))
}

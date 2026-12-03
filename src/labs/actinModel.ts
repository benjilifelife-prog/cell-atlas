import type { Rng } from '../scene/geometry/seededRandom'
import { lab } from './labData'

// The dendritic-nucleation picture of a leading edge, in two dimensions. Filaments grow
// at their barbed ends toward the membrane and push it; Arp2/3 starts new filaments on
// the sides of existing ones at 70°; capping protein stops barbed ends; old subunits are
// lost from pointed ends and return to a shared pool of monomers. The network therefore
// treadmills: built at the front, dismantled at the back.

const M = lab.actin.model
/** Length of one subunit along a filament, in scene units. */
export const SUBUNIT = 0.03
const BRANCH_ANGLE = (70 * Math.PI) / 180
const MAX_TILT = (80 * Math.PI) / 180
// How far behind the membrane Arp2/3 is active, and how far back the network is kept.
const ACTIVE_ZONE = 0.4
const DEPTH = 2.7
const HALF_WIDTH = 1.1

export interface Filament {
  /** Pointed end. */
  x: number
  y: number
  /** Direction of growth, radians from the direction of advance. */
  angle: number
  /** Subunits. */
  length: number
  capped: boolean
  /** Started by Arp2/3 on the side of another filament. */
  branch: boolean
}

export interface ActinNetwork {
  filaments: Filament[]
  /** Position of the membrane along the direction of advance. */
  edge: number
}

export interface ActinConditions {
  /** Actin monomers supplied, µM. */
  actin: number
  regulators: Record<string, boolean>
  /** Model changes from a drug: capRate, monomerFactor, lossFactor. */
  effect: Record<string, number>
}

export const tipOf = (f: Filament) => ({
  x: f.x + Math.cos(f.angle) * f.length * SUBUNIT,
  y: f.y + Math.sin(f.angle) * f.length * SUBUNIT,
})

export function createNetwork(): ActinNetwork {
  // A few seeds just behind the membrane, at the ±35° typical of a real leading edge.
  const filaments = Array.from({ length: 8 }, (_, i): Filament => ({
    x: -0.3,
    y: -0.9 + i * 0.26,
    angle: (i % 2 === 0 ? 1 : -1) * 0.61,
    length: 8,
    capped: false,
    branch: false,
  }))
  return { filaments, edge: 0 }
}

/** Fraction of the monomer pool that is not locked up in filaments. */
export function freeMonomers(network: ActinNetwork): number {
  const polymerised = network.filaments.reduce((sum, f) => sum + f.length, 0)
  return Math.max(0, 1 - polymerised / M.monomerPool)
}

/** Advances the network by dt seconds. */
export function stepNetwork(network: ActinNetwork, { actin, regulators, effect }: ActinConditions, dt: number, rng: Rng) {
  const available = actin * freeMonomers(network) * (effect.monomerFactor ?? 1)
  const growth = M.growthPerMicromolar * available * (regulators.profilin ? 1.5 : 0.8)
  const capRate = effect.capRate ?? (regulators.capping ? 0.35 : M.capRate)
  const loss = M.lossRate * (regulators.cofilin ? 1 : 0.2) * (effect.lossFactor ?? 1)

  // The membrane relaxes back a little unless it is being pushed.
  network.edge -= 0.02 * dt

  for (const f of network.filaments) {
    if (!f.capped) {
      // A tip pressed against the membrane grows more slowly, and what it adds pushes the membrane.
      const atMembrane = tipOf(f).x >= network.edge - 0.01
      f.length += growth * dt * (atMembrane ? 0.35 : 1)
      if (rng() < capRate * dt) f.capped = true
    }
    // Old subunits leave from the pointed end; the newest stretch is protected.
    if (f.length > M.atpSubunits) {
      const lost = Math.min(loss * dt, f.length)
      f.length -= lost
      f.x += Math.cos(f.angle) * lost * SUBUNIT
      f.y += Math.sin(f.angle) * lost * SUBUNIT
    }
    network.edge = Math.max(network.edge, tipOf(f).x)
  }

  network.filaments = network.filaments.filter(
    (f) => f.length > 1 && Math.abs(f.y) < HALF_WIDTH + 0.3 && f.x > network.edge - DEPTH,
  )

  if (network.filaments.length < M.maxFilaments) {
    if (regulators.arp23) {
      if (rng() < M.branchRate * (available / 10) * dt * 6) branch(network, rng)
    } else if (rng() < 0.08 * (available / 10) * dt) {
      // Without Arp2/3 a new filament only rarely starts by itself.
      network.filaments.push({
        x: network.edge - 0.15,
        y: (rng() * 2 - 1) * HALF_WIDTH,
        angle: (rng() * 2 - 1) * 0.6,
        length: 2,
        capped: false,
        branch: false,
      })
    }
  }
}

/** Arp2/3 starts a daughter filament on the side of a filament near the membrane. */
function branch(network: ActinNetwork, rng: Rng) {
  const mothers = network.filaments.filter((f) => tipOf(f).x > network.edge - ACTIVE_ZONE && f.length > 4)
  if (mothers.length === 0) return
  const mother = mothers[Math.floor(rng() * mothers.length)]
  const side = rng() < 0.5 ? 1 : -1
  // Take whichever side keeps the daughter pointing forward.
  const angle = [side, -side].map((s) => mother.angle + s * BRANCH_ANGLE).find((a) => Math.abs(a) < MAX_TILT)
  if (angle === undefined) return
  const back = Math.min(mother.length - 1, 1 + rng() * 8)
  const tip = tipOf(mother)
  const y = tip.y - Math.sin(mother.angle) * back * SUBUNIT
  if (Math.abs(y) > HALF_WIDTH) return
  network.filaments.push({
    x: tip.x - Math.cos(mother.angle) * back * SUBUNIT,
    y,
    angle,
    length: 1.5,
    capped: false,
    branch: true,
  })
}

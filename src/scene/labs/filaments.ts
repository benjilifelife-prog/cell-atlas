import { Vector3 } from 'three'

// Bead models of the two filaments, shared by the cytoskeleton lab scenes. Both are
// drawn at the same scale: about 47 nm to one scene unit.

const PROTOFILAMENTS = 13
/** Length of one tubulin monomer along the filament (4 nm). A dimer is twice this. */
export const TUBULIN = 0.085
export const MICROTUBULE_RADIUS = 0.2

/** A microtubule along x at height y: 13 protofilaments of alternating α- and β-tubulin. */
export function microtubuleBeads(y: number, from: number, to: number): { alpha: Vector3[]; beta: Vector3[] } {
  const alpha: Vector3[] = []
  const beta: Vector3[] = []
  for (let filament = 0; filament < PROTOFILAMENTS; filament++) {
    const angle = (filament / PROTOFILAMENTS) * Math.PI * 2
    // Neighbouring protofilaments are offset, which gives the lattice its shallow helix.
    const offset = (filament / PROTOFILAMENTS) * TUBULIN * 1.5
    for (let i = 0; from + offset + i * TUBULIN <= to; i++) {
      const bead = new Vector3(
        from + offset + i * TUBULIN,
        y + MICROTUBULE_RADIUS * Math.cos(angle),
        MICROTUBULE_RADIUS * Math.sin(angle),
      )
      ;(i % 2 === 0 ? alpha : beta).push(bead)
    }
  }
  return { alpha, beta }
}

/** Rise per subunit along an actin filament (2.75 nm). */
export const ACTIN_RISE = 0.055
export const ACTIN_RADIUS = 0.05
const ACTIN_TURN = (-166 * Math.PI) / 180

/** An actin filament along x at height y: two strands of subunits twisted around each other. */
export function actinBeads(y: number, from: number, to: number): Vector3[] {
  const beads: Vector3[] = []
  for (let i = 0; from + i * ACTIN_RISE <= to; i++) {
    const angle = i * ACTIN_TURN
    beads.push(new Vector3(from + i * ACTIN_RISE, y + ACTIN_RADIUS * Math.cos(angle), ACTIN_RADIUS * Math.sin(angle)))
  }
  return beads
}

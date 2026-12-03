import { Vector3 } from 'three'
import { mulberry32 } from '../geometry/seededRandom'

// A liver lobule laid flat in the xz-plane: a hexagon with the central vein at its
// centre, a portal triad at each corner, and plates of hepatocytes running between them.

/** Distance from the centre to the middle of a side. */
export const APOTHEM = 12
export const CORNER_RADIUS = APOTHEM / Math.cos(Math.PI / 6)
export const VEIN_RADIUS = 1
export const CELL_PITCH = 0.62
export const LAYERS = 3
const FIRST_RING = VEIN_RADIUS + 0.4
// A new plate starts between two others wherever they have drifted this far apart.
const WIDEST_GAP = 1.46

/** Distance from the centre to the lobule's edge in direction `angle`. */
export function edgeAt(angle: number): number {
  const sector = Math.PI / 3
  const within = ((angle % sector) + sector) % sector
  return APOTHEM / Math.cos(within - sector / 2)
}

export interface Hepatocyte {
  position: Vector3
  angle: number
  /** Place along the plate: 0 beside the central vein, 1 at the lobule's edge. */
  place: number
}

export interface Plate {
  angle: number
  from: number
  to: number
}

function buildPlates(): Plate[] {
  const plates: Plate[] = []
  let count = 12
  let from = FIRST_RING
  let offset = 0
  while (from < APOTHEM - 1) {
    for (let i = 0; i < count; i++) {
      const angle = offset + (i / count) * Math.PI * 2
      plates.push({ angle, from, to: edgeAt(angle) - 0.75 })
    }
    // The plates now present have this spacing at radius `from`; they need company where it doubles.
    const total = plates.filter((plate) => plate.from <= from).length
    const next = (WIDEST_GAP * total) / (Math.PI * 2)
    offset = Math.PI / total
    count = total
    from = Math.max(next, from + CELL_PITCH)
  }
  return plates
}

export const plates = buildPlates()

const rng = mulberry32(211)
export const hepatocytes: Hepatocyte[] = plates.flatMap(({ angle, from, to }) => {
  const cells: Hepatocyte[] = []
  for (let radius = from; radius <= to; radius += CELL_PITCH) {
    for (let layer = 0; layer < LAYERS; layer++) {
      // A little disorder, so the plates do not look machined.
      const jitter = (rng() - 0.5) * 0.08
      cells.push({
        position: new Vector3(Math.cos(angle) * radius, (layer - (LAYERS - 1) / 2) * CELL_PITCH, Math.sin(angle) * radius).addScalar(jitter),
        angle,
        place: Math.min(1, (radius - FIRST_RING) / (edgeAt(angle) - 0.75 - FIRST_RING)),
      })
    }
  }
  return cells
})

/** The six corners, where the portal triads sit. */
export const corners = Array.from({ length: 6 }, (_, i) => {
  const angle = (i * Math.PI) / 3
  return new Vector3(Math.cos(angle) * CORNER_RADIUS, 0, Math.sin(angle) * CORNER_RADIUS)
})

/** Directions that run between plates, where blood can flow inward. */
export const sinusoidAngles = (() => {
  const outer = plates.map((plate) => plate.angle).sort((a, b) => a - b)
  return outer.map((angle, i) => (angle + (outer[(i + 1) % outer.length] + (i === outer.length - 1 ? Math.PI * 2 : 0))) / 2)
})()

/** The hepatocyte singled out as "the cell in the atlas": midway along a plate that faces the viewer. */
export const featured = hepatocytes.reduce((best, cell) => {
  const score = (c: Hepatocyte) => Math.abs(c.place - 0.55) + Math.abs(c.angle - Math.PI / 2) * 0.5 + Math.abs(c.position.y - CELL_PITCH)
  return score(cell) < score(best) ? cell : best
})

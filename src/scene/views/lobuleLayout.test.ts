import { describe, expect, it } from 'vitest'
import { zonation } from '../../data/lobule'
import { APOTHEM, CELL_PITCH, CORNER_RADIUS, edgeAt, hepatocytes, plates, VEIN_RADIUS } from './lobuleLayout'

describe('lobule layout', () => {
  it('is a hexagon: nearest at the middle of a side, farthest at a corner', () => {
    expect(edgeAt(Math.PI / 6)).toBeCloseTo(APOTHEM)
    expect(edgeAt(0)).toBeCloseTo(CORNER_RADIUS)
    expect(edgeAt(Math.PI / 2)).toBeCloseTo(APOTHEM)
  })

  it('keeps every hepatocyte between the central vein and the edge', () => {
    expect(hepatocytes.length).toBeGreaterThan(1500)
    for (const cell of hepatocytes) {
      const radius = Math.hypot(cell.position.x, cell.position.z)
      expect(radius).toBeGreaterThan(VEIN_RADIUS)
      expect(radius).toBeLessThan(edgeAt(cell.angle))
      expect(cell.place).toBeGreaterThanOrEqual(0)
      expect(cell.place).toBeLessThanOrEqual(1)
    }
  })

  it('has about twenty hepatocytes from portal triad to central vein', () => {
    const longest = Math.max(...plates.map((plate) => (plate.to - plate.from) / CELL_PITCH))
    expect(longest).toBeGreaterThan(15)
    expect(longest).toBeLessThan(25)
  })

  it('leaves room for sinusoids between neighbouring plates', () => {
    // Plates present at a given radius must be further apart than a cell is wide.
    for (const radius of [2, 4, 7, 10]) {
      const present = plates.filter((plate) => plate.from <= radius && plate.to >= radius).length
      expect((2 * Math.PI * radius) / present).toBeGreaterThan(CELL_PITCH * 1.1)
    }
  })
})

describe('zonation', () => {
  it('runs in opposite directions for periportal and pericentral functions', () => {
    expect(zonation('periportal', 1)).toBe(1)
    expect(zonation('periportal', 0)).toBe(0)
    expect(zonation('pericentral', 0)).toBe(1)
    expect(zonation('pericentral', 1)).toBe(0)
  })

  it('confines the pericentral rim to the cells beside the central vein', () => {
    expect(zonation('pericentral-rim', 0.02)).toBe(1)
    expect(zonation('pericentral-rim', 0.3)).toBe(0)
  })
})

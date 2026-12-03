import { describe, expect, it } from 'vitest'
import { formatLength, nearestStop, roundLength, scales } from '../../data/scales'
import { gtp } from './gtpModel'

describe('schematic GTP', () => {
  const count = (element: string) => gtp.atoms.filter((atom) => atom.element === element).length

  it('has the heavy atoms of guanosine triphosphate, C10 N5 O14 P3, and one magnesium', () => {
    expect([count('C'), count('N'), count('O'), count('P'), count('Mg')]).toEqual([10, 5, 14, 3, 1])
  })

  it('joins bonded atoms at ordinary bond lengths', () => {
    for (const [a, b] of gtp.bonds) {
      const length = gtp.atoms[a].position.distanceTo(gtp.atoms[b].position)
      expect(length).toBeGreaterThan(0.11)
      expect(length).toBeLessThan(0.19)
    }
  })

  it('is about a nanometre long', () => {
    const xs = gtp.atoms.map((atom) => atom.position.x)
    const ys = gtp.atoms.map((atom) => atom.position.y)
    const extent = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
    expect(extent).toBeGreaterThan(0.9)
    expect(extent).toBeLessThan(1.8)
  })
})

describe('scales', () => {
  it('lists stops from widest to narrowest', () => {
    const widths = scales.stops.map((stop) => stop.widthNm)
    expect(widths).toEqual([...widths].sort((a, b) => b - a))
  })

  it('finds the stop nearest a field of view', () => {
    expect(nearestStop(30000).id).toBe('cell')
    expect(nearestStop(4).id).toBe('gtp')
  })

  it('writes lengths in natural units and picks round scale bars', () => {
    expect(formatLength(25000)).toBe('25 µm')
    expect(formatLength(8)).toBe('8 nm')
    expect(formatLength(0.5)).toBe('5 Å')
    expect(roundLength(730)).toBe(500)
    expect(roundLength(2.4)).toBe(2)
    expect(roundLength(0.19)).toBeCloseTo(0.1)
  })
})

import { describe, expect, it } from 'vitest'
import { formatLength, nearestStop, roundLength, scales } from './scales'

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

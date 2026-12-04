import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { emCell, emManifest } from './em'

const dir = path.join(import.meta.dirname, '../../data/em')

describe('real cell data', () => {
  it('has a surface for every layer the app offers', () => {
    for (const layer of emCell.layers) expect(emManifest.meshes[layer.id]?.parts.length).toBeGreaterThan(0)
  })

  it('keeps every surface inside the binary file, with indices that point at real vertices', () => {
    const file = readFileSync(path.join(dir, 'meshes.bin'))
    const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
    for (const mesh of Object.values(emManifest.meshes)) {
      for (const part of mesh!.parts) {
        expect(part.vertices).toBeLessThanOrEqual(65535)
        expect(part.positions + part.vertices * 6).toBeLessThanOrEqual(buffer.byteLength)
        const indices = new Uint16Array(buffer, part.indices, part.triangles * 3)
        let highest = 0
        for (const index of indices) if (index > highest) highest = index
        expect(highest).toBe(part.vertices - 1)
      }
    }
  })

  it('fits within a cell-sized box around its centre', () => {
    const file = readFileSync(path.join(dir, 'meshes.bin'))
    const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
    const { positions, vertices } = emManifest.meshes.cell!.parts[0]
    const xyz = new Int16Array(buffer, positions, vertices * 3)
    let furthest = 0
    for (const value of xyz) furthest = Math.max(furthest, Math.abs(value) * emManifest.unitMicrometres)
    expect(furthest).toBeGreaterThan(10)
    expect(furthest).toBeLessThan(30)
  })

  it('has a micrograph for every slice, in order of height', () => {
    const heights = emManifest.slices.planes.map((plane) => plane.height)
    expect(heights).toEqual([...heights].sort((a, b) => a - b))
    for (const plane of emManifest.slices.planes) expect(statSync(path.join(dir, 'slices', plane.file)).size).toBeGreaterThan(10_000)
  })

  it('reports measurements in the range expected of a hepatocyte', () => {
    const { cellVolume, mitochondria, mitochondriaVolumeFraction, nuclei } = emManifest.measured as Record<string, number>
    expect(cellVolume).toBeGreaterThan(3000)
    expect(cellVolume).toBeLessThan(20000)
    expect(mitochondria).toBeGreaterThan(500)
    expect(mitochondriaVolumeFraction).toBeGreaterThan(0.1)
    expect(mitochondriaVolumeFraction).toBeLessThan(0.35)
    expect(nuclei).toBe(2)
  })
})

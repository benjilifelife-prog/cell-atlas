import { describe, expect, it } from 'vitest'
import { loadStructure, NM, structureFiles, structureIndex } from './structures'

describe('protein structures', () => {
  it('has a coordinate file for every structure in the index, and no strays', () => {
    const indexed = structureIndex.structures.map((entry) => `/data/structures/${entry.id.toLowerCase()}.json`).sort()
    expect([...structureFiles].sort()).toEqual(indexed)
  })

  it('names and colours every chain, and labels only ligands that are present', async () => {
    for (const entry of structureIndex.structures) {
      const data = await loadStructure(entry.id)
      expect(data.id).toBe(entry.id)
      expect(data.source.url).toBe(`https://www.rcsb.org/structure/${entry.id}`)
      const grouped = entry.chains.flatMap((group) => group.ids)
      expect([...grouped].sort()).toEqual(data.chains.map((chain) => chain.id).sort())
      const present = new Set(data.ligands.map((ligand) => ligand.id))
      for (const ligand of entry.ligands) expect(present.has(ligand.id)).toBe(true)
      for (const chain of data.chains) expect(chain.xyz.length).toBe(chain.elements.length * 3)
    }
  })

  it('stores 6DPU with the plus end along x: 4 nm between tubulins and GMPCPP at the origin', async () => {
    const data = await loadStructure('6DPU')
    const centre = (id: string) => {
      const { trace } = data.chains.find((chain) => chain.id === id)!
      return trace.reduce((sum, value, i) => (i % 3 === 0 ? sum + value : sum), 0) / (trace.length / 3) * NM
    }
    const [alpha, beta, next, last] = data.protofilament!.map(centre)
    expect(beta - alpha).toBeGreaterThan(3.8)
    expect(beta - alpha).toBeLessThan(4.6)
    expect(next - beta).toBeGreaterThan(3.8)
    expect(last - next).toBeGreaterThan(3.8)
    // The nucleotide of the featured beta-tubulin lies between it and the next alpha.
    const gmpcpp = data.ligands.find((ligand) => ligand.id === 'G2P' && ligand.chain === data.dimer!.beta)!
    const x = gmpcpp.xyz.filter((_, i) => i % 3 === 0)
    expect(Math.abs(x.reduce((a, b) => a + b, 0) / x.length) * NM).toBeLessThan(0.1)
    expect(beta).toBeLessThan(0)
    expect(next).toBeGreaterThan(0)
  })
})

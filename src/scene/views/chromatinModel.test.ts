import { describe, expect, it } from 'vitest'
import { chromatin, levelAt } from '../../data/chromatin'
import { loadStructure, NM } from '../../data/structures'
import { beadString, BP_PER_TURN, CHROMATID, chromatidOffset, chromatidRadius, doubleHelix, loopPath, NUCLEOSOME_DIAMETER, solenoid, SOLENOID } from './chromatinModel'

describe('chromosome packing', () => {
  it('orders the levels from the double helix up, each with its own range of the zoom', () => {
    const widths = chromatin.levels.map((level) => level.widthNm)
    expect(widths).toEqual([...widths].sort((a, b) => a - b))
    for (const level of chromatin.levels) expect(levelAt(level.widthNm).id).toBe(level.id)
  })

  it('draws DNA as a right-handed helix 2 nm wide that turns once in about 10.5 base pairs', () => {
    const pairs = doubleHelix(43)
    for (const pair of pairs) expect(Math.hypot(pair.a.y, pair.a.z)).toBeCloseTo(1)
    // Looking along +x, a right-handed helix turns from +y toward +z as it advances.
    expect(pairs[1].a.clone().sub(pairs[0].a).dot(pairs[0].a.clone().set(0, -pairs[0].a.z, pairs[0].a.y))).toBeGreaterThan(0)
    const turn = pairs[21].a.x - pairs[0].a.x
    expect(turn / (21 / BP_PER_TURN)).toBeCloseTo(3.57, 1)
    // The two backbones are not opposite each other, which is what makes one groove wider.
    expect(pairs[0].a.distanceTo(pairs[0].b)).toBeLessThan(1.95)
  })

  it('never lets two nucleosomes overlap, open or closed, and packs the closed string shorter', () => {
    const length = (compaction: number) => {
      const beads = beadString(17, compaction)
      for (let i = 0; i < beads.length; i++) {
        for (let j = i + 1; j < beads.length; j++) expect(beads[i].position.distanceTo(beads[j].position)).toBeGreaterThan(NUCLEOSOME_DIAMETER)
      }
      return beads.at(-1)!.position.x - beads[0].position.x
    }
    expect(length(1)).toBeLessThan(length(0) / 2)
    expect(length(0.5)).toBeLessThan(length(0))
  })

  it('coils the string into a fibre about 30 nm across', () => {
    const beads = solenoid(4)
    expect(beads).toHaveLength(4 * SOLENOID.perTurn)
    const across = 2 * (Math.max(...beads.map((bead) => Math.hypot(bead.position.y, bead.position.z))) + NUCLEOSOME_DIAMETER / 2)
    expect(across).toBeGreaterThan(28)
    expect(across).toBeLessThan(33)
  })

  it('throws the fibre into loops about 300 nm long from an axis', () => {
    const { points, bases } = loopPath(10)
    expect(bases).toHaveLength(10)
    expect(Math.max(...points.map((point) => Math.hypot(point.y, point.z)))).toBeCloseTo(300)
    for (const { at } of bases) expect(Math.hypot(at.y, at.z)).toBeLessThan(30)
  })

  it('makes each chromatid about 700 nm thick, narrowest at the centromere, and the pair about 1,400 nm wide', () => {
    expect(chromatidRadius(-1200) * 2).toBeCloseTo(700, -1)
    expect(chromatidRadius(CHROMATID.centromereY)).toBeLessThan(chromatidRadius(-1200) * 0.7)
    expect(chromatidRadius(CHROMATID.halfLength)).toBe(0)
    const width = 2 * (chromatidOffset(-1200) + chromatidRadius(-1200))
    expect(width).toBeGreaterThan(1300)
    expect(width).toBeLessThan(1700)
    // The sisters touch at the centromere and nowhere else.
    expect(chromatidOffset(CHROMATID.centromereY)).toBeLessThanOrEqual(chromatidRadius(CHROMATID.centromereY) + 10)
    expect(chromatidOffset(-1200)).toBeGreaterThan(chromatidRadius(-1200))
  })

  it('has a real nucleosome: eight histones, and two 147-nucleotide strands of DNA wound into a disc about 11 nm across', async () => {
    const data = await loadStructure(chromatin.structureId)
    const dna = data.chains.filter((chain) => chain.nucleic)
    const histones = data.chains.filter((chain) => !chain.nucleic)
    expect(histones).toHaveLength(8)
    // A strand's first nucleotide has no phosphate, so 147 nucleotides are traced by 146 phosphorus atoms.
    expect(dna.map((chain) => chain.residues)).toEqual([146, 146])
    // Stored with the winding axis along z: the phosphates lie in a flat ring.
    const radii: number[] = []
    for (const chain of dna) {
      for (let i = 0; i < chain.trace.length; i += 3) {
        radii.push(Math.hypot(chain.trace[i], chain.trace[i + 1]) * NM)
        expect(Math.abs(chain.trace[i + 2]) * NM).toBeLessThan(3.2)
      }
    }
    expect(Math.max(...radii) * 2).toBeGreaterThan(9.5)
    expect(Math.max(...radii) * 2).toBeLessThan(12.5)
  })
})

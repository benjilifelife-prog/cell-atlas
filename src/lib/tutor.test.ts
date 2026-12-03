import { describe, expect, it } from 'vitest'
import { type Citable, parseAnswer } from './tutor'

const known: Citable = {
  reaction: (id) => id === 'complex-iv' || id === 'atp-synthase',
  perturbation: (id) => id === 'cyanide',
  organelle: (id) => id === 'mitochondrion',
  journey: () => false,
  structure: (id) => id === '6DPU',
}

describe('tutor answers', () => {
  it('turns citation tags into links, keeping the text around them', () => {
    const segments = parseAnswer('Cyanide blocks complex IV. [[r:complex-iv]] [[p:cyanide]] ATP falls.', known)
    expect(segments).toEqual([
      { type: 'text', text: 'Cyanide blocks complex IV. ' },
      { type: 'citation', kind: 'reaction', id: 'complex-iv' },
      { type: 'text', text: ' ' },
      { type: 'citation', kind: 'perturbation', id: 'cyanide' },
      { type: 'text', text: ' ATP falls.' },
    ])
  })

  it('drops a citation the app cannot follow, leaving no trace', () => {
    expect(parseAnswer('See this. [[r:made-up-step]]', known)).toEqual([{ type: 'text', text: 'See this. ' }])
    expect(parseAnswer('A structure [[s:9ZZZ]].', known)).toEqual([{ type: 'text', text: 'A structure ' }, { type: 'text', text: '.' }])
  })

  it('holds back a tag that has only partly arrived', () => {
    for (const partial of ['Blocked here. [', 'Blocked here. [[', 'Blocked here. [[r', 'Blocked here. [[r:comp', 'Blocked here. [[r:complex-iv]']) {
      expect(parseAnswer(partial, known)).toEqual([{ type: 'text', text: 'Blocked here. ' }])
    }
    expect(parseAnswer('Blocked here. [[r:complex-iv]]', known)).toHaveLength(2)
  })

  it('leaves ordinary square brackets alone', () => {
    expect(parseAnswer('The ratio [NADH]/[NAD⁺] rises.', known)).toEqual([{ type: 'text', text: 'The ratio [NADH]/[NAD⁺] rises.' }])
    expect(parseAnswer('It lowers [ATP]', known)).toEqual([{ type: 'text', text: 'It lowers [ATP]' }])
  })

  it('recognises structures by PDB id', () => {
    expect(parseAnswer('[[s:6DPU]]', known)).toEqual([{ type: 'citation', kind: 'structure', id: '6DPU' }])
  })
})

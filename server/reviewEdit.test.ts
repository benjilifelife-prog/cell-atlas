import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { setVerified } from './reviewEdit.ts'

const data = (file: string) => readFileSync(path.join(import.meta.dirname, '../data', file), 'utf8')

describe('setting a verified flag', () => {
  const glycolysis = data('reactions/glycolysis.json')

  it('changes one word in the file and nothing else', () => {
    const edited = setVerified(glycolysis, 'aldolase', true)!
    expect(edited.length).toBe(glycolysis.length - 1)
    const entries = JSON.parse(edited) as { id: string; verified: boolean }[]
    expect(entries.filter((entry) => entry.verified).map((entry) => entry.id)).toEqual(['aldolase'])
    // And back again, byte for byte.
    expect(setVerified(edited, 'aldolase', false)).toBe(glycolysis)
  })

  it('does not confuse an id with a longer one that starts the same way', () => {
    const chain = data('reactions/electron-transport.json')
    const entries = JSON.parse(setVerified(chain, 'complex-i', true)!) as { id: string; verified: boolean }[]
    expect(entries.filter((entry) => entry.verified).map((entry) => entry.id)).toEqual(['complex-i'])
  })

  it('reports an entry that is not in the file', () => {
    expect(setVerified(glycolysis, 'no-such-reaction', true)).toBeUndefined()
  })

  it('finds the flag of an entry that has other ids nested inside it', () => {
    const structures = data('structures.json')
    const edited = JSON.parse(setVerified(structures, '3J8Y', true)!) as { structures: { id: string; verified: boolean }[] }
    expect(edited.structures.filter((entry) => entry.verified).map((entry) => entry.id)).toEqual(['3J8Y'])
  })

  it('sets the single flag of a file that describes one thing', () => {
    const em = data('em.json')
    expect((JSON.parse(setVerified(em, null, true)!) as { verified: boolean }).verified).toBe(true)
  })

  it('works on every perturbation and journey', () => {
    for (const file of ['perturbations.json', 'journeys.json']) {
      const text = data(file)
      for (const entry of JSON.parse(text) as { id: string }[]) {
        const edited = JSON.parse(setVerified(text, entry.id, true)!) as { id: string; verified: boolean }[]
        expect(edited.filter((e) => e.verified).map((e) => e.id)).toEqual([entry.id])
      }
    }
  })
  it('sets the flag of a lecture, which has objectives and questions with ids of their own', () => {
    const courseText = data('course.json')
    const edited = JSON.parse(setVerified(courseText, 'lecture-13', true)!) as { lectures: { id: string; verified: boolean }[] }
    expect(edited.lectures.filter((lecture) => lecture.verified).map((lecture) => lecture.id)).toEqual(['lecture-13'])
    expect(setVerified(setVerified(courseText, 'lecture-13', true)!, 'lecture-13', false)).toBe(courseText)
  })
})

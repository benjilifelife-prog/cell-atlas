import { describe, expect, it } from 'vitest'
import { course, lectureReactions, linkName } from './course'

describe('course', () => {
  it('links every objective to something that exists in the atlas', () => {
    for (const lecture of course.lectures) {
      for (const objective of lecture.objectives) {
        expect(objective.see.length, objective.id).toBeGreaterThan(0)
        for (const link of objective.see) expect(linkName(link), `${objective.id} -> ${link.id}`).toBeDefined()
      }
    }
  })

  it('gives every objective except the open-ended ones at least one practice question', () => {
    for (const lecture of course.lectures) {
      const practised = new Set(lecture.questions.map((question) => question.objective))
      const unpractised = lecture.objectives.filter((objective) => !practised.has(objective.id)).map((objective) => objective.id)
      expect(unpractised.every((id) => id.includes('broken') || id.includes('mitosis'))).toBe(true)
    }
  })

  it('starts each lecture unverified and gathers the reactions it touches', () => {
    const lecture = course.lectures[0]
    expect(lecture.verified).toBe(false)
    const ids = lectureReactions(lecture).map((reaction) => reaction.id)
    expect(ids).toContain('cyclin-d-cdk4')
    expect(ids).toContain('atm-kinase')
    expect(ids).toContain('mtorc1')
  })
})

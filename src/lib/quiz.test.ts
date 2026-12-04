import { describe, expect, it } from 'vitest'
import { atlas } from '../data/loader'
import { study } from '../data/study'
import { mulberry32 } from '../scene/geometry/seededRandom'
import { course } from '../data/course'
import { courseQuestion, makeQuestion, type Question } from './quiz'

describe('quiz questions', () => {
  const rng = mulberry32(7)
  const questions: Question[] = []
  for (let i = 0; i < 400; i++) questions.push(makeQuestion(atlas, atlas.reactions, study.perturbations, rng, questions.at(-1)))

  it('always include the right answer exactly once among distinct options', () => {
    for (const question of questions) {
      const ids = question.options.map((option) => option.id)
      const labels = question.options.map((option) => option.label)
      expect(ids.filter((id) => id === question.answerId)).toHaveLength(1)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(labels).size).toBe(labels.length)
      expect(ids.length).toBe(4)
    }
  })

  it('cover every kind of question', () => {
    expect(new Set(questions.map((question) => question.kind)).size).toBe(6)
  })

  it('never offer another enzyme with the same regulator as a wrong answer', () => {
    for (const question of questions.filter((q) => q.kind === 'regulator')) {
      const withRegulator = question.options.filter((option) =>
        atlas.reactionById.get(option.id)!.regulators.some((regulator) => regulator.name === question.subject),
      )
      expect(withRegulator).toHaveLength(1)
    }
  })

  it('stay within the pool they are given', () => {
    const pool = atlas.reactions.filter((reaction) => reaction.pathway === 'urea-cycle')
    const local = mulberry32(3)
    for (let i = 0; i < 60; i++) {
      const question = makeQuestion(atlas, pool, study.perturbations, local)
      expect(atlas.reactionById.get(question.reactionId!)!.pathway).toBe('urea-cycle')
    }
  })
})

describe('lecture questions', () => {
  const lecture = course.lectures[0]

  it('asks each of a lecture\'s questions once before running out, keeping the right answer right', () => {
    const rng = mulberry32(5)
    const asked = new Set<string>()
    for (let i = 0; i < lecture.questions.length; i++) {
      const question = courseQuestion(lecture, rng, asked)!
      const source = lecture.questions.find((candidate) => candidate.id === question.courseQuestionId)!
      expect(question.options.find((option) => option.id === question.answerId)!.label).toBe(source.options[source.answer])
      asked.add(question.courseQuestionId!)
    }
    expect(asked.size).toBe(lecture.questions.length)
    expect(courseQuestion(lecture, rng, asked)).toBeUndefined()
  })
})

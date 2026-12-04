import raw from '@data/course.json'
import { z } from 'zod'
import { atlas } from './loader'
import { structureIndex } from './structures'
import { study } from './study'
import { viewData } from './views'

// The user's course, lecture by lecture: each learning objective with a short answer and
// the places in the atlas where it can be seen, and questions to practise on.

const linkSchema = z.strictObject({ kind: z.enum(['reaction', 'perturbation', 'journey', 'organelle', 'view', 'structure']), id: z.string() })
const lectureSchema = z.strictObject({
  id: z.string().regex(/^lecture-\d+$/),
  name: z.string(),
  number: z.number().int(),
  summary: z.string(),
  objectives: z.array(z.strictObject({ id: z.string(), text: z.string(), answer: z.string(), see: z.array(linkSchema) })).min(1),
  questions: z.array(
    z.strictObject({
      id: z.string(),
      /** The objective this question practises. */
      objective: z.string(),
      prompt: z.string(),
      options: z.array(z.string()).length(4),
      /** Index of the right option. */
      answer: z.number().int().min(0).max(3),
      explanation: z.string(),
    }),
  ),
  verified: z.boolean(),
})
const schema = z.strictObject({ course: z.string(), note: z.string(), lectures: z.array(lectureSchema) })

export const course = schema.parse(raw)
export type Lecture = z.infer<typeof lectureSchema>
export type CourseLink = z.infer<typeof linkSchema>

/** The name of whatever a link points at, or undefined if there is no such thing. */
export function linkName(link: CourseLink): string | undefined {
  switch (link.kind) {
    case 'reaction':
      return atlas.reactionById.get(link.id)?.name
    case 'perturbation':
      return study.perturbationById.get(link.id)?.name
    case 'journey':
      return study.journeyById.get(link.id)?.name
    case 'organelle':
      return atlas.organelleById.get(link.id)?.name
    case 'view':
      return viewData.views.find((view) => view.id === link.id)?.name
    case 'structure':
      return structureIndex.structures.find((entry) => entry.id === link.id)?.name
  }
}

for (const lecture of course.lectures) {
  const objectives = new Set(lecture.objectives.map((objective) => objective.id))
  for (const objective of lecture.objectives) {
    for (const link of objective.see) {
      if (linkName(link) === undefined) throw new Error(`course.json: ${objective.id} links to unknown ${link.kind} "${link.id}"`)
    }
  }
  for (const question of lecture.questions) {
    if (!objectives.has(question.objective)) throw new Error(`course.json: question ${question.id} names unknown objective "${question.objective}"`)
    if (new Set(question.options).size !== question.options.length) throw new Error(`course.json: question ${question.id} repeats an option`)
  }
}

export const lectureById = new Map(course.lectures.map((lecture) => [lecture.id, lecture]))

/** The reactions a lecture touches, directly or through its journeys and perturbations. */
export function lectureReactions(lecture: Lecture) {
  const ids = new Set<string>()
  for (const { kind, id } of lecture.objectives.flatMap((objective) => objective.see)) {
    if (kind === 'reaction') ids.add(id)
    if (kind === 'journey') for (const stop of study.journeyById.get(id)!.stops) if (stop.reactionId) ids.add(stop.reactionId)
    if (kind === 'perturbation') for (const target of study.perturbationById.get(id)!.targets) ids.add(target.reactionId)
  }
  return [...ids].map((id) => atlas.reactionById.get(id)!)
}

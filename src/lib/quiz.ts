import type { Atlas } from '../data/atlas'
import type { Reaction } from '../data/schema'
import type { Perturbation } from '../data/study'

// Quiz questions are generated from the atlas data, so new reactions and diseases are
// quizzed without anything being written for them.

type GeneratedKind = 'location' | 'enzyme' | 'pathway' | 'regulator' | 'target' | 'disease'
/** 'course' questions are written by hand for a lecture; the rest are generated from the data. */
export type QuestionKind = GeneratedKind | 'course'

export interface Question {
  kind: QuestionKind
  prompt: string
  /** The thing being asked about: an equation, a name. */
  subject: string
  options: { id: string; label: string }[]
  answerId: string
  /** Shown after answering. */
  explanation: string
  /** The reaction the question is about, to fly to afterwards, where there is one. */
  reactionId?: string
  /** For a lecture's question: its id, so that it is not asked again too soon. */
  courseQuestionId?: string
}

type Rng = () => number

const OPTION_COUNT = 4

function shuffle<T>(items: T[], rng: Rng): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const pick = <T>(items: T[], rng: Rng): T => items[Math.floor(rng() * items.length)]

/** The first sentences of a summary, up to about `limit` characters. */
function opening(text: string, limit = 260): string {
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text]
  let result = ''
  for (const sentence of sentences) {
    if (result && result.length + sentence.length > limit) break
    result += sentence
  }
  return result.trim()
}

/**
 * The right answer plus distractors, shuffled. Distractors are taken from `near` first
 * (plausible wrong answers), then from `far`, skipping anything with the same label.
 */
function optionsFor<T>(answer: T, near: T[], far: T[], idOf: (item: T) => string, labelOf: (item: T) => string, rng: Rng) {
  const chosen = [answer]
  const labels = new Set([labelOf(answer)])
  for (const candidate of [...shuffle(near, rng), ...shuffle(far, rng)]) {
    if (chosen.length === OPTION_COUNT) break
    if (labels.has(labelOf(candidate))) continue
    labels.add(labelOf(candidate))
    chosen.push(candidate)
  }
  return shuffle(chosen, rng).map((item) => ({ id: idOf(item), label: labelOf(item) }))
}

const reactionOptions = (answer: Reaction, all: Reaction[], rng: Rng, exclude: (reaction: Reaction) => boolean = () => false) => {
  const others = all.filter((reaction) => reaction !== answer && !exclude(reaction))
  return optionsFor(
    answer,
    others.filter((reaction) => reaction.pathway === answer.pathway || reaction.organelle === answer.organelle),
    others,
    (reaction) => reaction.id,
    (reaction) => reaction.name,
    rng,
  )
}

const makers: Record<GeneratedKind, (atlas: Atlas, pool: Reaction[], perturbations: Perturbation[], rng: Rng) => Question | undefined> = {
  location(atlas, pool, _, rng) {
    const reaction = pick(pool, rng)
    const home = atlas.organelleById.get(reaction.organelle)!
    return {
      kind: 'location',
      prompt: 'Where in the cell does this happen?',
      subject: `${reaction.name}: ${reaction.equation}`,
      options: optionsFor(home, [], atlas.organelles.filter((organelle) => organelle !== home), (o) => o.id, (o) => o.name, rng),
      answerId: home.id,
      explanation: opening(reaction.summary),
      reactionId: reaction.id,
    }
  },
  enzyme(atlas, pool, _, rng) {
    const reaction = pick(pool, rng)
    return {
      kind: 'enzyme',
      prompt: 'Which step is this?',
      subject: reaction.equation,
      options: reactionOptions(reaction, atlas.reactions, rng, (other) => other.equation === reaction.equation),
      answerId: reaction.id,
      explanation: opening(reaction.summary),
      reactionId: reaction.id,
    }
  },
  pathway(atlas, pool, _, rng) {
    const reaction = pick(pool, rng)
    const pathway = atlas.pathwayById.get(reaction.pathway)!
    return {
      kind: 'pathway',
      prompt: 'Which pathway does this step belong to?',
      subject: reaction.name,
      options: optionsFor(pathway, [], atlas.pathways.filter((other) => other !== pathway), (p) => p.id, (p) => p.name, rng),
      answerId: pathway.id,
      explanation: opening(reaction.summary),
      reactionId: reaction.id,
    }
  },
  regulator(atlas, pool, _, rng) {
    const regulated = pool.filter((reaction) => reaction.regulators.length > 0)
    if (regulated.length === 0) return undefined
    const reaction = pick(regulated, rng)
    const regulator = pick(reaction.regulators, rng)
    // Another enzyme with the same regulator would also be a right answer, so leave those out.
    const shares = (other: Reaction) => other.regulators.some((r) => r.name === regulator.name)
    return {
      kind: 'regulator',
      prompt: regulator.effect === 'activator' ? 'Which enzyme does this activate?' : 'Which enzyme does this inhibit?',
      subject: regulator.name,
      options: reactionOptions(reaction, atlas.reactions, rng, shares),
      answerId: reaction.id,
      explanation: opening(reaction.summary),
      reactionId: reaction.id,
    }
  },
  target: (atlas, pool, perturbations, rng) => perturbationQuestion('target', atlas, pool, perturbations, rng),
  disease: (atlas, pool, perturbations, rng) => perturbationQuestion('disease', atlas, pool, perturbations, rng),
}

function perturbationQuestion(kind: 'target' | 'disease', atlas: Atlas, pool: Reaction[], perturbations: Perturbation[], rng: Rng): Question | undefined {
  const inPool = new Set(pool.map((reaction) => reaction.id))
  const candidates = perturbations.filter(
    (perturbation) => (perturbation.kind === 'disease') === (kind === 'disease') && inPool.has(perturbation.targets[0].reactionId),
  )
  if (candidates.length === 0) return undefined
  const perturbation = pick(candidates, rng)
  const hit = new Set(perturbation.targets.map((target) => target.reactionId))
  const reaction = atlas.reactionById.get(perturbation.targets[0].reactionId)!
  return {
    kind,
    prompt: kind === 'disease' ? 'A defect in which step causes this disease?' : 'Which step does this act on?',
    subject: perturbation.name,
    options: reactionOptions(reaction, atlas.reactions, rng, (other) => hit.has(other.id)),
    answerId: reaction.id,
    explanation: perturbation.mechanism,
    reactionId: reaction.id,
  }
}

const KINDS = Object.keys(makers) as GeneratedKind[]

/**
 * A random question about one of the reactions in `pool`. `avoid` is the previous
 * question, so that the same thing is not asked twice running.
 */
export function makeQuestion(atlas: Atlas, pool: Reaction[], perturbations: Perturbation[], rng: Rng, avoid?: Question): Question {
  for (let attempt = 0; attempt < 30; attempt++) {
    const question = makers[pick(KINDS, rng)](atlas, pool, perturbations, rng)
    if (!question || question.options.length < 2) continue
    if (avoid && avoid.kind === question.kind && avoid.subject === question.subject && attempt < 20) continue
    return question
  }
  // A pool of one reaction can always be asked about its location.
  return makers.location(atlas, pool, perturbations, rng)!
}

/** One of a lecture's own questions, with its options shuffled. */
export function courseQuestion(
  lecture: { name: string; number: number; questions: { id: string; prompt: string; options: string[]; answer: number; explanation: string }[] },
  rng: Rng,
  asked: ReadonlySet<string>,
): Question | undefined {
  const fresh = lecture.questions.filter((question) => !asked.has(question.id))
  if (fresh.length === 0) return undefined
  const chosen = pick(fresh, rng)
  const options = shuffle(chosen.options.map((label, i) => ({ id: String(i), label })), rng)
  return {
    kind: 'course',
    prompt: `Lecture ${lecture.number}: ${lecture.name}`,
    subject: chosen.prompt,
    options,
    answerId: String(chosen.answer),
    explanation: chosen.explanation,
    courseQuestionId: chosen.id,
  }
}

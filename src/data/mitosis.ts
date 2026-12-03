import raw from '@data/mitosis.json'
import { z } from 'zod'

const stageId = z.enum(['interphase', 'prophase', 'prometaphase', 'metaphase', 'anaphase', 'telophase', 'cytokinesis'])
const schema = z.strictObject({
  note: z.string(),
  /** In order. `until` is where the stage ends on a timeline running from 0 to 1. */
  stages: z.array(
    z.strictObject({ id: stageId, name: z.string(), until: z.number(), summary: z.string(), microtubules: z.string(), actin: z.string() }),
  ),
  failure: z.strictObject({ name: z.string(), summary: z.string(), actin: z.string() }),
})

export const mitosis = schema.parse(raw)
export type StageId = z.infer<typeof stageId>

const starts = new Map<StageId, { from: number; until: number }>()
mitosis.stages.forEach((stage, i) => starts.set(stage.id, { from: i === 0 ? 0 : mitosis.stages[i - 1].until, until: stage.until }))

/** How far through a stage the timeline is: 0 before it begins, 1 once it has ended. */
export function stageProgress(id: StageId, t: number): number {
  const { from, until } = starts.get(id)!
  return Math.min(1, Math.max(0, (t - from) / (until - from)))
}

export const stageStart = (id: StageId) => starts.get(id)!.from

/** The stage the timeline is in at time t. */
export function stageAt(t: number) {
  return mitosis.stages.find((stage) => t < stage.until) ?? mitosis.stages.at(-1)!
}

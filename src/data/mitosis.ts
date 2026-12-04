import raw from '@data/mitosis.json'
import { z } from 'zod'
import { atlas } from './loader'

const stageId = z.enum(['interphase', 'prophase', 'prometaphase', 'metaphase', 'anaphase', 'telophase', 'cytokinesis'])
const microtubuleKind = z.enum(['kinetochore', 'interpolar', 'astral', 'interphase'])
const experimentId = z.enum(['monopolar', 'unattached'])
const schema = z.strictObject({
  note: z.string(),
  /** In order. `until` is where the stage ends on a timeline running from 0 to 1. */
  stages: z.array(
    z.strictObject({
      id: stageId,
      name: z.string(),
      until: z.number(),
      summary: z.string(),
      microtubules: z.string(),
      actin: z.string(),
      /** Reactions in the atlas that do this stage's work. */
      machines: z.array(z.string()),
    }),
  ),
  failure: z.strictObject({ name: z.string(), summary: z.string(), actin: z.string() }),
  /** The classes of microtubule the scene tells apart by colour. */
  microtubuleKinds: z.array(z.strictObject({ id: microtubuleKind, name: z.string(), color: z.string().regex(/^#[0-9a-f]{6}$/), role: z.string() })).length(4),
  /** Ways of breaking the spindle. Each holds the cell at the metaphase-to-anaphase transition. */
  experiments: z.array(z.strictObject({ id: experimentId, name: z.string(), reactionId: z.string(), summary: z.string(), arrest: z.string() })),
})

export const mitosis = schema.parse(raw)
export type StageId = z.infer<typeof stageId>
export type MicrotubuleKind = z.infer<typeof microtubuleKind>
export type ExperimentId = z.infer<typeof experimentId>

for (const id of [...mitosis.stages.flatMap((stage) => stage.machines), ...mitosis.experiments.map((experiment) => experiment.reactionId)]) {
  if (!atlas.reactionById.has(id)) throw new Error(`mitosis.json: unknown reaction "${id}"`)
}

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

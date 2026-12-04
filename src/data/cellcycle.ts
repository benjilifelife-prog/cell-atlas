import raw from '@data/cellcycle.json'
import { z } from 'zod'
import { atlas } from './loader'
import { study } from './study'

// The cell cycle control view: the phases, the three transitions and what each checks,
// the conditions that can be changed, and the explanation for each outcome.

const phaseId = z.enum(['g1', 's', 'g2', 'm'])
const transitionId = z.enum(['start', 'g2m', 'spindle'])
const conditionId = z.enum(['mitogens', 'damage', 'unreplicated', 'unattached'])
const lesionId = z.enum(['rb', 'p53', 'cdk46'])
const cyclinId = z.enum(['g1', 'g1s', 's', 'm'])
const outcomeId = z.enum(['cycling', 'g0', 'committed', 'inhibitor', 'rb-bypass', 'damage-g1', 'damage-ignored', 'damage-g2', 'unreplicated', 'unattached'])

const schema = z.strictObject({
  note: z.string(),
  phases: z
    .array(
      z.strictObject({
        id: phaseId,
        name: z.string(),
        hours: z.number().positive(),
        /** Share of the ring the phase is given, which need not follow its duration. */
        drawn: z.number().positive(),
        color: z.string(),
        description: z.string(),
      }),
    )
    .length(4),
  g0: z.strictObject({ name: z.string(), description: z.string() }),
  transitions: z.array(
    z.strictObject({
      id: transitionId,
      name: z.string(),
      short: z.string(),
      /** The phase the gate lies in, and how far through that phase (0 to 1). */
      phase: phaseId,
      at: z.number().min(0).max(1),
      asks: z.string(),
      driver: z.string(),
      /** The reaction in the atlas that pushes the cell through this gate. */
      reactionId: z.string(),
      description: z.string(),
    }),
  ),
  cyclins: z.array(z.strictObject({ id: cyclinId, name: z.string(), partner: z.string(), color: z.string(), note: z.string() })),
  conditions: z.array(z.strictObject({ id: conditionId, name: z.string(), default: z.boolean(), description: z.string() })),
  lesions: z.array(z.strictObject({ id: lesionId, name: z.string(), description: z.string(), perturbationId: z.string() })),
  outcomes: z.record(outcomeId, z.string()),
})

export const cellCycle = schema.parse(raw)
export type PhaseId = z.infer<typeof phaseId>
export type TransitionId = z.infer<typeof transitionId>
export type ConditionId = z.infer<typeof conditionId>
export type LesionId = z.infer<typeof lesionId>
export type CyclinId = z.infer<typeof cyclinId>
export type OutcomeId = z.infer<typeof outcomeId>

for (const transition of cellCycle.transitions) {
  if (!atlas.reactionById.has(transition.reactionId)) throw new Error(`cellcycle.json: unknown reaction "${transition.reactionId}"`)
}
for (const lesion of cellCycle.lesions) {
  if (!study.perturbationById.has(lesion.perturbationId)) throw new Error(`cellcycle.json: unknown perturbation "${lesion.perturbationId}"`)
}

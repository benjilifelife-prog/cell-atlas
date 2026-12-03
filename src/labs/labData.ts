import raw from '@data/labs/cytoskeleton.json'
import { z } from 'zod'

// The cytoskeleton lab's names, explanations and model constants, from /data.

const control = z.object({
  label: z.string(),
  unit: z.string(),
  min: z.number(),
  max: z.number(),
  step: z.number(),
  default: z.number(),
})
/** A drug or toxin: what it is, and which constants of the model it changes. */
const drug = z.object({ id: z.string(), name: z.string(), description: z.string(), effect: z.record(z.string(), z.number()) })
const legend = z.array(z.object({ color: z.string(), label: z.string() }))
const model = z.record(z.string(), z.number())

const labSchema = z.object({
  note: z.string(),
  microtubule: z.object({
    title: z.string(),
    intro: z.string(),
    legend,
    model,
    controls: z.object({ tubulin: control, hydrolysis: control }),
    drugs: z.array(drug),
  }),
  actin: z.object({
    title: z.string(),
    intro: z.string(),
    legend,
    model,
    controls: z.object({ actin: control }),
    regulators: z.array(z.object({ id: z.string(), name: z.string(), description: z.string(), default: z.boolean() })),
    drugs: z.array(drug),
  }),
  motors: z.object({
    title: z.string(),
    intro: z.string(),
    controls: z.object({ atp: control }),
    analogue: z.object({ id: z.string(), name: z.string(), description: z.string() }),
    motors: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        track: z.enum(['microtubule', 'actin']),
        /** +1 walks toward the plus or barbed end, -1 toward the minus end. */
        direction: z.number(),
        towards: z.string(),
        /** Possible step lengths in nanometres. */
        stepNm: z.array(z.number()),
        maxStepsPerSecond: z.number(),
        /** ATP concentration (µM) at which the motor runs at half its top speed. */
        km: z.number(),
        color: z.string(),
        /** The four stages of one step, in order. */
        cycle: z.array(z.string()).length(4),
      }),
    ),
  }),
})

export const lab = labSchema.parse(raw)
export type Drug = z.infer<typeof drug>
export type Control = z.infer<typeof control>
export type MotorSpec = (typeof lab.motors.motors)[number]
export type LabScene = 'microtubule' | 'actin' | 'motors' | 'structures'

/** The model changes made by the selected drug, or none. */
export function effectOf(drugs: Drug[], id: string | null): Record<string, number> {
  return drugs.find((candidate) => candidate.id === id)?.effect ?? {}
}

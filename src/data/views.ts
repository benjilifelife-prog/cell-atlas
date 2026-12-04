import raw from '@data/views.json'
import { z } from 'zod'
import { atlas } from './loader'

// The other ways of looking at the cell: whole views that replace it, the kinesin ride,
// and the fluorescent stains of microscope mode.

const viewId = z.enum(['cell', 'em', 'cycle', 'chromatin', 'mitosis', 'lobule', 'scales'])
const schema = z.strictObject({
  views: z.array(z.strictObject({ id: viewId, name: z.string(), description: z.string() })),
  ride: z.strictObject({
    name: z.string(),
    description: z.string(),
    speedMicrometresPerSecond: z.number().positive(),
    stepNanometres: z.number().positive(),
    /** Shown one after another during the ride. */
    facts: z.array(z.string()).min(1),
  }),
  stains: z.array(
    z.strictObject({
      id: z.string(),
      name: z.string(),
      binds: z.string(),
      color: z.string().regex(/^#[0-9a-f]{6}$/),
      /** What lights up: an organelle id, or "organelle:part" for one part of it. */
      targets: z.array(z.string()).min(1),
      default: z.boolean(),
      note: z.string(),
    }),
  ),
})

export const viewData = schema.parse(raw)
export type ViewId = z.infer<typeof viewId>
export type Stain = (typeof viewData.stains)[number]

for (const stain of viewData.stains) {
  for (const target of stain.targets) {
    const organelleId = target.split(':')[0]
    if (!atlas.organelleById.has(organelleId)) throw new Error(`views.json: stain "${stain.id}" targets unknown organelle "${organelleId}"`)
  }
}

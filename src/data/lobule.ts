import raw from '@data/lobule.json'
import { z } from 'zod'
import { atlas } from './loader'

const profile = z.enum(['periportal', 'pericentral', 'pericentral-rim'])
const schema = z.strictObject({
  intro: z.string(),
  note: z.string(),
  labels: z.strictObject({ centralVein: z.string(), portalTriad: z.string(), periportal: z.string(), pericentral: z.string(), you: z.string() }),
  flows: z.array(z.strictObject({ id: z.enum(['blood', 'bile']), name: z.string(), color: z.string(), description: z.string() })),
  /** Things hepatocytes do more of at one end of the plate than the other. */
  functions: z.array(
    z.strictObject({
      id: z.string(),
      name: z.string(),
      profile,
      color: z.string().regex(/^#[0-9a-f]{6}$/),
      /** The matching pathway in the atlas, if there is one. */
      pathwayId: z.string().nullable(),
      description: z.string(),
    }),
  ),
})

export const lobule = schema.parse(raw)
export type ZonationProfile = z.infer<typeof profile>

for (const entry of lobule.functions) {
  if (entry.pathwayId && !atlas.pathwayById.has(entry.pathwayId)) {
    throw new Error(`lobule.json: function "${entry.id}" names unknown pathway "${entry.pathwayId}"`)
  }
}

const smoothstep = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/**
 * How strongly a hepatocyte carries out a zoned function, from 0 to 1, given its place on
 * the plate: 0 beside the central vein, 1 beside a portal triad.
 */
export function zonation(profile: ZonationProfile, place: number): number {
  if (profile === 'periportal') return smoothstep(0.15, 0.9, place)
  if (profile === 'pericentral') return 1 - smoothstep(0.1, 0.85, place)
  return 1 - smoothstep(0.08, 0.16, place)
}

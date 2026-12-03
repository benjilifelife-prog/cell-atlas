import raw from '@data/scales.json'
import { z } from 'zod'

const schema = z.strictObject({
  note: z.string(),
  /** Places to stop on the way in, widest first. `widthNm` is how much of the world the view then spans. */
  stops: z.array(z.strictObject({ id: z.string(), name: z.string(), widthNm: z.number().positive(), size: z.string(), description: z.string() })).min(2),
  labels: z.record(z.string(), z.string()),
})

export const scales = schema.parse(raw)

/** The widest and narrowest fields of view the zoom allows, in nanometres. */
export const WIDEST = scales.stops[0].widthNm
export const NARROWEST = scales.stops.at(-1)!.widthNm * 0.75

/** The stop whose scale is nearest to a field of view `widthNm` wide. */
export function nearestStop(widthNm: number) {
  return scales.stops.reduce((best, stop) =>
    Math.abs(Math.log(stop.widthNm / widthNm)) < Math.abs(Math.log(best.widthNm / widthNm)) ? stop : best,
  )
}

/** A length in nanometres in the most natural unit. */
export function formatLength(nm: number): string {
  if (nm >= 1000) return `${+(nm / 1000).toPrecision(2)} µm`
  if (nm >= 1) return `${+nm.toPrecision(2)} nm`
  return `${+(nm * 10).toPrecision(2)} Å`
}

/** A round length (1, 2 or 5 times a power of ten) no longer than `maxNm`, for a scale bar. */
export function roundLength(maxNm: number): number {
  const power = 10 ** Math.floor(Math.log10(maxNm))
  const lead = maxNm / power
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power
}

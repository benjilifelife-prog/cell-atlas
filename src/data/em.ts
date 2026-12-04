import raw from '@data/em.json'
import manifestJson from '@data/em/cell.json'
import meshesUrl from '@data/em/meshes.bin?url'
import { z } from 'zod'

// A real hepatocyte reconstructed from electron micrographs (OpenOrganelle, jrc_mus-liver).
// data/em.json says what it is and whose work it is; data/em/ holds what is drawn, written
// by the scripts in tools/em from the published volumes: cell.json (measurements and where
// each surface is in meshes.bin), meshes.bin, and one micrograph per micrometre in slices/.

const layerId = z.enum(['cell', 'nuclei', 'mitochondria', 'er', 'sinusoid'])
const schema = z.strictObject({
  name: z.string(),
  summary: z.string(),
  sample: z.string(),
  credits: z.string(),
  license: z.string(),
  links: z.array(z.strictObject({ label: z.string(), url: z.string().url() })),
  layers: z.array(z.strictObject({ id: layerId, name: z.string(), color: z.string(), default: z.boolean(), description: z.string() })),
  /** Measurements to show, each with what it should be compared against. */
  comparisons: z.array(z.strictObject({ measure: z.string(), label: z.string(), unit: z.string(), note: z.string() })),
  micrograph: z.string(),
  caveats: z.array(z.string()),
  labels: z.strictObject({ nucleus: z.string(), secondNucleus: z.string(), sinusoid: z.string() }),
  verified: z.boolean(),
})

const part = z.object({
  vertices: z.number().int(),
  triangles: z.number().int(),
  /** Byte offsets into meshes.bin: int16 xyz positions, int8 xyz normals, uint16 indices, and optionally a uint8 shade per vertex. */
  positions: z.number().int(),
  normals: z.number().int(),
  indices: z.number().int(),
  shades: z.number().int().optional(),
})
const manifestSchema = z.object({
  dataset: z.string(),
  /** Micrometres per unit of stored position. */
  unitMicrometres: z.number(),
  frame: z.string(),
  measured: z.record(z.string(), z.union([z.number(), z.array(z.number())])),
  nucleusCentres: z.array(z.tuple([z.number(), z.number(), z.number()])),
  sinusoidPoint: z.tuple([z.number(), z.number(), z.number()]),
  meshes: z.record(layerId, z.object({ parts: z.array(part), areaSquareMicrometres: z.number() })),
  slices: z.object({
    pixelMicrometres: z.number(),
    /** The area every slice covers, in micrometres from the cell's centre. */
    extent: z.object({ x: z.tuple([z.number(), z.number()]), z: z.tuple([z.number(), z.number()]) }),
    /** From the lowest slice to the highest; `height` is micrometres above the cell's centre. */
    planes: z.array(z.object({ file: z.string(), height: z.number() })),
  }),
})

export const emCell = schema.parse(raw)
export const emManifest = manifestSchema.parse(manifestJson)
export type EmLayerId = z.infer<typeof layerId>
export type EmMeshPart = z.infer<typeof part>

for (const comparison of emCell.comparisons) {
  if (typeof emManifest.measured[comparison.measure] !== 'number') throw new Error(`em.json: no measurement called "${comparison.measure}"`)
}

const sliceUrls = import.meta.glob<string>('/data/em/slices/*.jpg', { eager: true, query: '?url', import: 'default' })

/** Address of the micrograph for a slice. */
export function sliceUrl(file: string): string {
  const url = sliceUrls[`/data/em/slices/${file}`]
  if (!url) throw new Error(`Missing micrograph ${file}`)
  return url
}

let meshes: Promise<ArrayBuffer> | undefined

/** The surfaces' binary data, fetched once. */
export function loadEmMeshes(): Promise<ArrayBuffer> {
  meshes ??= fetch(meshesUrl).then((response) => {
    if (!response.ok) throw new Error(`Could not load the cell's surfaces (${response.status})`)
    return response.arrayBuffer()
  })
  return meshes
}

import { CanvasTexture, SRGBColorSpace } from 'three'
import { mulberry32 } from './seededRandom'

const SIZE = 512

/**
 * Fibrillar centres on the cut face, as [u, v, radius] in a unit disc (v up). The texture
 * paints them and the interior view anchors reaction slots to the same positions.
 */
export const FIBRILLAR_CENTRES: [number, number, number][] = [
  [0.4, 0.32, 0.14],
  [0.52, -0.3, 0.12],
  [0.16, -0.55, 0.1],
  [-0.42, 0.28, 0.13],
  [-0.48, -0.32, 0.14],
  [-0.12, 0.58, 0.1],
]
/** Width of the dense fibrillar component around each centre, in the same units. */
export const DENSE_RIM = 0.08

/**
 * Painted cross-section of a nucleolus with its three zones: pale fibrillar centres (rDNA),
 * each wrapped in a dark dense fibrillar component (rRNA being made and modified), in a
 * grainy granular component (ribosomal subunits being assembled).
 */
export function createNucleolusTexture(seed = 9): CanvasTexture {
  const rng = mulberry32(seed)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const half = SIZE / 2
  const toPixel = (u: number, v: number): [number, number] => [half + u * half, half - v * half]

  // Granular component: fine grain on a violet ground.
  ctx.fillStyle = '#6a35a6'
  ctx.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(168, 120, 230, 0.5)' : 'rgba(50, 20, 96, 0.5)'
    ctx.beginPath()
    ctx.arc(rng() * SIZE, rng() * SIZE, 1 + rng() * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const [u, v, radius] of FIBRILLAR_CENTRES) {
    const [x, y] = toPixel(u, v)
    ctx.fillStyle = '#2c0f5c'
    ctx.beginPath()
    ctx.arc(x, y, (radius + DENSE_RIM) * half, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d9c2ff'
    ctx.beginPath()
    ctx.arc(x, y, radius * half, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

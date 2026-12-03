import { CanvasTexture, SRGBColorSpace } from 'three'
import { mulberry32, randomRange } from './seededRandom'

const SIZE = 512
const PORE_GAPS = 26

/**
 * Painted cross-section of a nucleus, as it looks in an electron micrograph: pale
 * euchromatin, dark heterochromatin clumped against the envelope and broken by clear
 * channels at the nuclear pores, and the double membrane of the envelope at the rim.
 * The disc fills the texture, matching the UVs of a CircleGeometry.
 */
export function createChromatinTexture(seed = 5): CanvasTexture {
  const rng = mulberry32(seed)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const middle = SIZE / 2
  const radius = SIZE / 2

  const blob = (x: number, y: number, size: number, color: string) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(x - size, y - size, size * 2, size * 2)
  }
  const polar = (distance: number, angle: number): [number, number] => [
    middle + Math.cos(angle) * distance,
    middle + Math.sin(angle) * distance,
  ]

  // Euchromatin: pale ground with soft mottling.
  const ground = ctx.createRadialGradient(middle, middle, 0, middle, middle, radius)
  ground.addColorStop(0, '#a6aaf0')
  ground.addColorStop(1, '#8589dc')
  ctx.fillStyle = ground
  ctx.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 700; i++) {
    const [x, y] = polar(radius * Math.sqrt(rng()), rng() * Math.PI * 2)
    blob(x, y, randomRange(rng, 6, 20), rng() < 0.5 ? 'rgba(190, 194, 255, 0.16)' : 'rgba(84, 88, 180, 0.16)')
  }

  // Heterochromatin: dense clumps against the envelope, a few islands further in.
  for (let i = 0; i < 520; i++) {
    const [x, y] = polar(radius * randomRange(rng, 0.8, 0.95), rng() * Math.PI * 2)
    blob(x, y, randomRange(rng, 8, 24), 'rgba(40, 42, 122, 0.55)')
  }
  for (let i = 0; i < 26; i++) {
    const [x, y] = polar(radius * randomRange(rng, 0.2, 0.75), rng() * Math.PI * 2)
    blob(x, y, randomRange(rng, 10, 26), 'rgba(40, 42, 122, 0.4)')
  }

  // Pore channels: heterochromatin is excluded beneath each nuclear pore.
  for (let i = 0; i < PORE_GAPS; i++) {
    const angle = ((i + rng() * 0.5) / PORE_GAPS) * Math.PI * 2
    for (const distance of [0.97, 0.92, 0.87]) {
      const [x, y] = polar(radius * distance, angle)
      blob(x, y, 11, 'rgba(160, 164, 240, 0.8)')
    }
  }

  // Nuclear envelope: two membranes with the perinuclear space between them.
  const ring = (distance: number, width: number, color: string) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(middle, middle, radius * distance, 0, Math.PI * 2)
    ctx.stroke()
  }
  ring(0.955, 3, '#2b2d78')
  ring(0.972, 6, '#c9ccff')
  ring(0.99, 5, '#2b2d78')

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

import { type BufferGeometry, MathUtils, SphereGeometry } from 'three'
import { mergeParts } from './parametric'
import { mulberry32, randomRange } from './seededRandom'

const CISTERNA_COUNT = 6
const CISTERNA_SPACING = 0.27
const CISTERNA_HALF_THICKNESS = 0.085
const VESICLE_COUNT = 18

// Shared curvature bows the whole stack into a shallow cup that opens toward the trans face.
const bow = (x: number, z: number) => 0.16 * x * x + 0.1 * z * z

function cisterna(width: number, depth: number, y: number, offsetX: number): BufferGeometry {
  const geometry = new SphereGeometry(1, 40, 14).scale(width, CISTERNA_HALF_THICKNESS, depth)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    position.setY(i, position.getY(i) + bow(x, position.getZ(i)))
  }
  geometry.translate(offsetX, y, 0)
  geometry.computeVertexNormals()
  return geometry
}

/**
 * Golgi stack in a local frame where +y runs from the cis face (toward the nucleus) to
 * the trans face. Cisternae shrink toward the trans side, where vesicles bud off.
 */
export function buildGolgi(seed = 31): BufferGeometry {
  const rng = mulberry32(seed)
  const parts: BufferGeometry[] = []
  const top = ((CISTERNA_COUNT - 1) / 2) * CISTERNA_SPACING

  for (let i = 0; i < CISTERNA_COUNT; i++) {
    const t = i / (CISTERNA_COUNT - 1)
    const width = MathUtils.lerp(1.75, 1.2, t)
    const depth = MathUtils.lerp(1.05, 0.8, t)
    parts.push(cisterna(width, depth, i * CISTERNA_SPACING - top, randomRange(rng, -0.08, 0.08)))
  }

  for (let i = 0; i < VESICLE_COUNT; i++) {
    const radius = randomRange(rng, 0.09, 0.17)
    const atRim = rng() < 0.5
    // Half the vesicles hug the rims of the cisternae, the rest leave the trans face.
    const x = atRim ? (rng() < 0.5 ? -1 : 1) * randomRange(rng, 1.5, 2.1) : randomRange(rng, -1.1, 1.1)
    const z = randomRange(rng, -0.8, 0.8)
    const y = bow(x, z) + (atRim ? randomRange(rng, -top, top) : top + randomRange(rng, 0.3, 0.9))
    parts.push(new SphereGeometry(radius, 12, 8).translate(x, y, z))
  }

  return mergeParts(parts)
}

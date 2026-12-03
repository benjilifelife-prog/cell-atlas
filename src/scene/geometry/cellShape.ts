import { type BufferGeometry, SphereGeometry, Vector3 } from 'three'

/** Half-width of the cell along each axis, in scene units. */
export const CELL_RADIUS = 9

// The cell is a superellipsoid: exponent 2 is a sphere, higher values approach a cube.
// 4 gives the rounded polyhedral look of a hepatocyte.
const EXPONENT = 4

// Shells are drawn with the +x/+z quadrant removed so the interior is visible.
// These are the SphereGeometry phi parameters that leave that window open.
export const CUT_PHI_START = Math.PI
export const CUT_PHI_LENGTH = Math.PI * 1.5

// Hepatocyte polarity. The top and bottom faces (±y) are sinusoidal: they face the blood
// and carry microvilli. The four side faces touch neighbouring hepatocytes, and the bile
// canaliculus runs around them as a groove at the equator (y = 0).
export const CANALICULUS = { halfWidth: 0.42, depth: 0.38 }
/** Faces whose normal has at least this much |y| count as sinusoidal. */
export const SINUSOIDAL_MIN_NORMAL_Y = 0.8

function superNorm(x: number, y: number, z: number): number {
  return (Math.abs(x) ** EXPONENT + Math.abs(y) ** EXPONENT + Math.abs(z) ** EXPONENT) ** (1 / EXPONENT)
}

// Low-frequency bumps so the surface does not look machined.
function bump(unit: Vector3): number {
  return 0.012 * (Math.sin(unit.x * 5.1 + 1.3) + Math.sin(unit.y * 4.3 + 0.4) + Math.sin(unit.z * 4.7 + 2.1))
}

/** Distance from the centre to the cell surface along a unit direction. */
function surfaceDistance(unit: Vector3, scale: number): number {
  const smooth = (CELL_RADIUS * (1 + bump(unit))) / superNorm(unit.x, unit.y, unit.z)
  const height = unit.y * smooth
  const groove = CANALICULUS.depth * Math.exp(-((height / CANALICULUS.halfWidth) ** 2))
  return (smooth - groove) * scale
}

/** True if the point lies in the quadrant that the cutaway window removes. */
export function inCutaway(p: Vector3): boolean {
  return p.x > 0 && p.z > 0
}

export function insideCell(p: Vector3, margin = 0): boolean {
  return superNorm(p.x, p.y, p.z) < CELL_RADIUS - margin
}

/** Point where a ray from the centre along `direction` meets the cell surface (scaled by `scale`). */
export function surfacePoint(direction: Vector3, scale = 1): Vector3 {
  const unit = direction.clone().normalize()
  return unit.multiplyScalar(surfaceDistance(unit, scale))
}

/** Outward normal of the cell surface along `direction` (ignores the bumps and the groove). */
export function surfaceNormal(direction: Vector3): Vector3 {
  const power = EXPONENT - 1
  return new Vector3(
    Math.sign(direction.x) * Math.abs(direction.x) ** power,
    Math.sign(direction.y) * Math.abs(direction.y) ** power,
    Math.sign(direction.z) * Math.abs(direction.z) ** power,
  ).normalize()
}

/** Cell-shaped shell with the cutaway window, at `scale` times the cell size. */
export function createCellShell(scale = 1): BufferGeometry {
  // Many rows, so the narrow canalicular groove is resolved.
  const geometry = new SphereGeometry(1, 128, 192, CUT_PHI_START, CUT_PHI_LENGTH)
  const position = geometry.attributes.position
  const unit = new Vector3()
  for (let i = 0; i < position.count; i++) {
    unit.fromBufferAttribute(position, i).normalize()
    const distance = surfaceDistance(unit, scale)
    position.setXYZ(i, unit.x * distance, unit.y * distance, unit.z * distance)
  }
  geometry.computeVertexNormals()
  return geometry
}

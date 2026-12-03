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

function superNorm(x: number, y: number, z: number): number {
  return (Math.abs(x) ** EXPONENT + Math.abs(y) ** EXPONENT + Math.abs(z) ** EXPONENT) ** (1 / EXPONENT)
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
  return unit.multiplyScalar((CELL_RADIUS * scale) / superNorm(unit.x, unit.y, unit.z))
}

// Low-frequency bumps so the surface does not look machined.
function bump(unit: Vector3): number {
  return 0.012 * (Math.sin(unit.x * 5.1 + 1.3) + Math.sin(unit.y * 4.3 + 0.4) + Math.sin(unit.z * 4.7 + 2.1))
}

/** Cell-shaped shell with the cutaway window, at `scale` times the cell size. */
export function createCellShell(scale = 1): BufferGeometry {
  const geometry = new SphereGeometry(1, 96, 64, CUT_PHI_START, CUT_PHI_LENGTH)
  const position = geometry.attributes.position
  const unit = new Vector3()
  for (let i = 0; i < position.count; i++) {
    unit.fromBufferAttribute(position, i).normalize()
    const distance = (CELL_RADIUS * scale * (1 + bump(unit))) / superNorm(unit.x, unit.y, unit.z)
    position.setXYZ(i, unit.x * distance, unit.y * distance, unit.z * distance)
  }
  geometry.computeVertexNormals()
  return geometry
}

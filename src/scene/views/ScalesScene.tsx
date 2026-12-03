import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Color, CylinderGeometry, DoubleSide, type Group, type InstancedMesh, MathUtils, Matrix4, type Mesh, type MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { NARROWEST, WIDEST } from '../../data/scales'
import { mulberry32, randomRange, randomUnitVector } from '../geometry/seededRandom'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { detailPalette, palette } from '../palette'
import { anchorPosition } from '../screenAnchors'
import { ELEMENT_STYLE, gtp } from './gtpModel'
import { setSegment } from './segments'

// Everything in this scene is placed in nanometres, around one GTP molecule at the origin,
// and the whole world is scaled so that the chosen field of view fills the frame. Zooming
// changes that scale; the camera never moves.

/** Scene units that the field of view is fitted to. */
export const VIEW_UNITS = 22
/** The field of view: its width in nanometres, as a logarithm, and where it is heading. */
export const scalesClock = { logWidth: Math.log(WIDEST), target: Math.log(WIDEST) }
export const fieldOfView = () => Math.exp(scalesClock.logWidth)

// True sizes, in nanometres.
const CELL_RADIUS = 12500
const CELL_CENTRE = new Vector3(-2500, -1200, 800)
const NUCLEUS_RADIUS = 4000
const NUCLEUS_CENTRE = new Vector3(-3500, -5200, 1500)
const CENTROSOME = new Vector3(-5000, -11.2, 0)
const MICROTUBULE_RADIUS = 12.5
const PROTOFILAMENT_RADIUS = 11.2
const TUBULIN = 4
const TUBULIN_RADIUS = 2.25
const LATTICE_HALF_LENGTH = 240
const RIBOSOME_RADIUS = 12.5
const ACTIN_RADIUS = 3.5
const VESICLE = new Vector3(178, 94, 0)
const VESICLE_RADIUS = 50
// The microtubule's axis lies just below the origin, so that the top protofilament passes through it.
const AXIS_Y = -PROTOFILAMENT_RADIUS
// A filament is never drawn thinner than this fraction of the field of view.
const THINNEST = 0.0016

const Y_AXIS = new Vector3(0, 1, 0)
const tubulinColors = { alpha: '#c9d5e8', beta: '#7f97c2' }

type Segment = [Vector3, Vector3]

function buildWorld() {
  const rng = mulberry32(401)
  const fromAxis = (p: Vector3) => Math.hypot(p.y - AXIS_Y, p.z)

  // Mitochondria through the cell, clear of the nucleus and of the microtubule being followed.
  const mitochondria: { position: Vector3; quaternion: Quaternion; size: number }[] = [
    { position: new Vector3(900, -900, -500), quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 1.1), size: 620 },
  ]
  while (mitochondria.length < 170) {
    const position = randomUnitVector(rng).multiplyScalar(CELL_RADIUS * 0.92 * Math.cbrt(rng())).add(CELL_CENTRE)
    if (position.distanceTo(NUCLEUS_CENTRE) < NUCLEUS_RADIUS + 900 || fromAxis(position) < 1100) continue
    mitochondria.push({ position, quaternion: new Quaternion().setFromUnitVectors(Y_AXIS, randomUnitVector(rng)), size: randomRange(rng, 500, 700) })
  }

  // The other microtubules of the cell, radiating from the centrosome.
  const others: Segment[] = []
  while (others.length < 16) {
    const direction = randomUnitVector(rng)
    const tip = CENTROSOME.clone().addScaledVector(direction, 7000 + rng() * 9000)
    if (tip.distanceTo(CELL_CENTRE) > CELL_RADIUS * 0.97 || direction.x > 0.93) continue
    others.push([CENTROSOME, tip])
  }

  const ribosomes: Vector3[] = []
  while (ribosomes.length < 280) {
    const p = new Vector3(randomRange(rng, -1500, 1500), randomRange(rng, -750, 750), randomRange(rng, -750, 750))
    if (fromAxis(p) < 42 || p.distanceTo(VESICLE) < VESICLE_RADIUS + 16) continue
    ribosomes.push(p)
  }

  // The wall of the microtubule near the origin: thirteen protofilaments of alternating α and β.
  // Monomers sit at odd multiples of 2 nm, so β is centred at -2 and the next α at +2.
  const alpha: Vector3[] = []
  const beta: Vector3[] = []
  for (let filament = 0; filament < 13; filament++) {
    const angle = (filament / 13) * Math.PI * 2
    // Neighbouring protofilaments are staggered, giving the lattice its shallow helix.
    const stagger = filament * (12 / 13)
    for (let i = -80; i <= 80; i++) {
      const x = i * TUBULIN + 2 + (filament === 0 ? 0 : stagger % TUBULIN)
      if (Math.abs(x) > LATTICE_HALF_LENGTH) continue
      // The dimer at the origin and its neighbour are drawn separately, so they can be seen through.
      if (filament === 0 && x >= -6.5 && x <= 2.5) continue
      const bead = new Vector3(x, AXIS_Y + PROTOFILAMENT_RADIUS * Math.cos(angle), PROTOFILAMENT_RADIUS * Math.sin(angle))
      const index = Math.round((x - 2 - (filament === 0 ? 0 : stagger % TUBULIN)) / TUBULIN)
      ;(index % 2 === 0 ? alpha : beta).push(bead)
    }
  }

  return { mitochondria, others, ribosomes, alpha, beta }
}

interface FilamentsProps {
  segments: Segment[]
  /** True radius in nanometres. */
  radius: number
  color: string
}

/** Straight filaments, thickened when the view is so wide that their true width would vanish. */
function Filaments({ segments, radius, color }: FilamentsProps) {
  const mesh = useRef<InstancedMesh>(null)
  const rod = useMemo(() => new CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), [])
  const drawn = useRef(0)
  const scratch = useMemo(() => ({ matrix: new Matrix4(), quaternion: new Quaternion(), direction: new Vector3(), scale: new Vector3() }), [])

  useFrame(() => {
    if (!mesh.current) return
    const shown = Math.max(radius, fieldOfView() * THINNEST)
    if (shown === drawn.current) return
    drawn.current = shown
    segments.forEach(([a, b], i) => {
      scratch.direction.subVectors(b, a)
      const length = scratch.direction.length()
      scratch.quaternion.setFromUnitVectors(Y_AXIS, scratch.direction.divideScalar(length))
      mesh.current!.setMatrixAt(i, scratch.matrix.compose(a, scratch.quaternion, scratch.scale.set(shown, length, shown)))
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, segments.length]} geometry={rod} frustumCulled={false}>
      <OrganelleMaterial color={color} />
    </instancedMesh>
  )
}

function Spheres({ points, radius, color, detail = 1 }: { points: Vector3[]; radius: number; color: string; detail?: number }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!mesh.current) return
    const matrix = new Matrix4()
    points.forEach((p, i) => mesh.current!.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z)))
    mesh.current.instanceMatrix.needsUpdate = true
  }, [points])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, points.length]} frustumCulled={false}>
      <icosahedronGeometry args={[radius, detail]} />
      <OrganelleMaterial color={color} />
    </instancedMesh>
  )
}

/** The GTP molecule as balls and sticks, lying in the interface between two tubulins. */
function Gtp() {
  const atoms = useRef<InstancedMesh>(null)
  const bonds = useRef<InstancedMesh>(null)
  const stick = useMemo(() => new CylinderGeometry(0.018, 0.018, 1, 6).translate(0, 0.5, 0), [])

  useLayoutEffect(() => {
    if (!atoms.current || !bonds.current) return
    const matrix = new Matrix4()
    const color = new Color()
    gtp.atoms.forEach(({ element, position }, i) => {
      const { radius, color: hex } = ELEMENT_STYLE[element]
      atoms.current!.setMatrixAt(i, matrix.makeScale(radius, radius, radius).setPosition(position))
      atoms.current!.setColorAt(i, color.set(hex))
    })
    gtp.bonds.forEach(([a, b], i) => setSegment(bonds.current!, i, gtp.atoms[a].position, gtp.atoms[b].position))
    atoms.current.instanceMatrix.needsUpdate = true
    atoms.current.instanceColor!.needsUpdate = true
    bonds.current.instanceMatrix.needsUpdate = true
  }, [])

  return (
    <>
      <instancedMesh ref={atoms} args={[undefined, undefined, gtp.atoms.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 3]} />
        <OrganelleMaterial color="#ffffff" roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={bonds} args={[undefined, undefined, gtp.bonds.length]} geometry={stick} frustumCulled={false}>
        <OrganelleMaterial color="#d8dde8" />
      </instancedMesh>
    </>
  )
}

// The GTP sits where one dimer meets the next, turned a little so that its rings face the viewer.
const GTP_POSITION = new Vector3(0, 0.5, 0)
const GTP_TURN = new Quaternion().setFromAxisAngle(Y_AXIS, 0.45)
const featured = [
  { key: 'alpha', x: -6, color: tubulinColors.alpha },
  { key: 'beta', x: -2, color: tubulinColors.beta },
  { key: 'nextAlpha', x: 2, color: tubulinColors.alpha },
]

/**
 * One continuous zoom from a whole hepatocyte down to a single GTP molecule held by
 * β-tubulin in the wall of a microtubule: a factor of ten thousand.
 */
export function ScalesScene() {
  const gl = useThree((state) => state.gl)
  const world = useRef<Group>(null)
  const cellLevel = useRef<Group>(null)
  const cytoplasm = useRef<Group>(null)
  const lattice = useRef<Group>(null)
  const molecule = useRef<Group>(null)
  const shells = useRef<(Mesh | null)[]>([])
  const { mitochondria, others, ribosomes, alpha, beta } = useMemo(buildWorld, [])
  const mitochondriaMesh = useRef<InstancedMesh>(null)
  const followed: Segment[] = useMemo(
    () => [
      [CENTROSOME, new Vector3(-LATTICE_HALF_LENGTH, AXIS_Y, 0)],
      [new Vector3(LATTICE_HALF_LENGTH, AXIS_Y, 0), new Vector3(9300, AXIS_Y, 0)],
    ],
    [],
  )
  const actin: Segment[] = useMemo(() => [[new Vector3(-900, 150, -420), new Vector3(1100, 230, 380)]], [])
  const stalk: Segment[] = useMemo(() => [[new Vector3(178, 7, 0), new Vector3(178, VESICLE.y - VESICLE_RADIUS, 0)]], [])

  useLayoutEffect(() => {
    if (!mitochondriaMesh.current) return
    const matrix = new Matrix4()
    const scale = new Vector3()
    mitochondria.forEach(({ position, quaternion, size }, i) => mitochondriaMesh.current!.setMatrixAt(i, matrix.compose(position, quaternion, scale.setScalar(size))))
    mitochondriaMesh.current.instanceMatrix.needsUpdate = true
  }, [mitochondria])

  // The wheel zooms the world rather than moving the camera.
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      scalesClock.target = MathUtils.clamp(scalesClock.target + event.deltaY * 0.0022, Math.log(NARROWEST), Math.log(WIDEST))
    }
    gl.domElement.addEventListener('wheel', onWheel, { passive: true })
    return () => gl.domElement.removeEventListener('wheel', onWheel)
  }, [gl])

  useFrame((_, delta) => {
    if (!world.current) return
    scalesClock.logWidth = MathUtils.damp(scalesClock.logWidth, scalesClock.target, 3.2, Math.min(delta, 0.1))
    const width = fieldOfView()
    const scale = VIEW_UNITS / width
    world.current.scale.setScalar(scale)

    // Each level of detail is drawn only where it can be seen.
    if (cellLevel.current) cellLevel.current.visible = width > 900
    if (cytoplasm.current) cytoplasm.current.visible = width > 25 && width < 14000
    if (lattice.current) lattice.current.visible = width < 2600
    if (molecule.current) molecule.current.visible = width < 70
    // The three tubulins around the GTP turn glassy as the view closes in on it.
    const glass = MathUtils.clamp((width - 14) / 36, 0, 1)
    for (const shell of shells.current) {
      if (!shell) continue
      const material = shell.material as MeshStandardMaterial
      material.opacity = MathUtils.lerp(0.13, 0.999, glass)
      material.depthWrite = glass > 0.9
    }

    // Points for the labels, in scene units.
    const at = (key: string, x: number, y: number, z: number) => anchorPosition(`scales:${key}`).set(x * scale, y * scale, z * scale)
    at('nucleus', NUCLEUS_CENTRE.x, NUCLEUS_CENTRE.y + NUCLEUS_RADIUS * 0.6, NUCLEUS_CENTRE.z + NUCLEUS_RADIUS * 0.7)
    at('mitochondrion', mitochondria[0].position.x, mitochondria[0].position.y + 250, mitochondria[0].position.z)
    // The microtubule's label keeps its place in the frame as the view narrows.
    at('microtubule', -0.3 * width, AXIS_Y + Math.max(MICROTUBULE_RADIUS, width * THINNEST), 0)
    at('vesicle', VESICLE.x, VESICLE.y + VESICLE_RADIUS, VESICLE.z)
    at('ribosome', ribosomes[0].x, ribosomes[0].y + RIBOSOME_RADIUS, ribosomes[0].z)
    at('actin', 100, 190, 0)
    for (const { key, x } of featured) at(key, x, TUBULIN_RADIUS, 0)
    at('gtp', GTP_POSITION.x, GTP_POSITION.y + 0.5, GTP_POSITION.z)
    for (const [key, point] of Object.entries(gtp.parts)) {
      const placed = point.clone().applyQuaternion(GTP_TURN).add(GTP_POSITION)
      at(key, placed.x, placed.y, placed.z)
    }
  })

  return (
    <group ref={world}>
      <group ref={cellLevel}>
        <mesh position={CELL_CENTRE} renderOrder={10}>
          <sphereGeometry args={[CELL_RADIUS, 64, 48]} />
          <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.4} roughness={0.25} side={DoubleSide} film />
        </mesh>
        <mesh position={NUCLEUS_CENTRE}>
          <sphereGeometry args={[NUCLEUS_RADIUS, 48, 36]} />
          <OrganelleMaterial color={palette.nucleus} />
        </mesh>
        <mesh position={CENTROSOME}>
          <icosahedronGeometry args={[220, 2]} />
          <OrganelleMaterial color={palette.centrosome} />
        </mesh>
        <instancedMesh ref={mitochondriaMesh} args={[undefined, undefined, mitochondria.length]} frustumCulled={false}>
          <capsuleGeometry args={[0.5, 2, 4, 12]} />
          <OrganelleMaterial color={palette.mitochondrion} />
        </instancedMesh>
        <Filaments segments={others} radius={MICROTUBULE_RADIUS} color={palette.cytoskeleton} />
      </group>

      <Filaments segments={followed} radius={MICROTUBULE_RADIUS} color={tubulinColors.beta} />

      <group ref={cytoplasm}>
        <Spheres points={ribosomes} radius={RIBOSOME_RADIUS} color={palette.ribosome} />
        <Filaments segments={actin} radius={ACTIN_RADIUS} color={detailPalette.actin} />
        <mesh position={VESICLE}>
          <icosahedronGeometry args={[VESICLE_RADIUS, 4]} />
          <OrganelleMaterial color={palette.vesicle} />
        </mesh>
        <Filaments segments={stalk} radius={1} color="#ffd84d" />
        <Spheres points={[new Vector3(170, 5.5, 0), new Vector3(186, 5.5, 0)]} radius={3.2} color="#ffd84d" detail={2} />
      </group>

      <group ref={lattice}>
        <Spheres points={alpha} radius={TUBULIN_RADIUS} color={tubulinColors.alpha} detail={2} />
        <Spheres points={beta} radius={TUBULIN_RADIUS} color={tubulinColors.beta} detail={2} />
        {featured.map(({ key, x, color }, i) => (
          <mesh
            key={key}
            ref={(mesh) => {
              shells.current[i] = mesh
            }}
            position={[x, 0, 0]}
            renderOrder={5}
          >
            <icosahedronGeometry args={[TUBULIN_RADIUS, 4]} />
            <OrganelleMaterial color={color} opacity={0.999} />
          </mesh>
        ))}
      </group>

      <group ref={molecule} position={GTP_POSITION} quaternion={GTP_TURN}>
        <Gtp />
      </group>
    </group>
  )
}

import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, Color, CylinderGeometry, type Group, type InstancedMesh, LatheGeometry, MathUtils, Matrix4, Quaternion, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { chromatin, levelAt, type LevelId, NARROWEST, nucleosomeEntry, WIDEST } from '../../data/chromatin'
import { NM } from '../../data/structures'
import { mulberry32 } from '../geometry/seededRandom'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { anchorPosition } from '../screenAnchors'
import { chromatinClock, chromatinField, useChromatinStore } from '../../state/useChromatinStore'
import { StructureModel } from '../structures/StructureModel'
import { useStructure } from '../structures/useStructure'
import {
  type Bead,
  beadString,
  CHROMATID,
  chromatidOffset,
  chromatidRadius,
  CORE_HEIGHT,
  CORE_RADIUS,
  DNA_RADIUS,
  doubleHelix,
  FIBRE_RADIUS,
  LOOP_LENGTH,
  loopPath,
  NUCLEOSOME_DIAMETER,
  solenoid,
  SOLENOID,
  WRAP_OFFSET,
  WRAP_RADIUS,
} from './chromatinModel'
import { setSegment } from './segments'
import { VIEW_UNITS } from './worldZoom'

// Each level of packing is built in nanometres about the origin. The whole world is scaled
// so that the chosen field of view fills the frame, and only the level nearest to that
// scale is drawn. Zooming changes the scale; the camera never moves.

const DNA_COLOR = nucleosomeEntry.chains.find((group) => group.label === 'DNA')?.color ?? '#c7cbe0'
const HISTONE_COLOR = '#8f7fe8'
const RING_COLOR = '#ffb347'
const HP1_COLOR = '#b14dff'
const CHROMOSOME_COLOR = '#9d8cff'
const BEADS = 17
const Z_AXIS = new Vector3(0, 0, 1)

/** Pins a label of the level being shown to a point given in nanometres. */
function pin(key: string, x: number, y: number, z: number) {
  anchorPosition(`chromatin:${key}`).set(x, y, z).multiplyScalar(VIEW_UNITS / chromatinField())
}

/** A stretch of bare DNA: two backbones, and each base pair as two half-rungs coloured by base. */
function DoubleHelix() {
  const pairs = useMemo(() => doubleHelix(76), [])
  const strands = useMemo(
    () => [pairs.map((pair) => pair.a), pairs.map((pair) => pair.b)].map((points) => new TubeGeometry(new CatmullRomCurve3(points), points.length * 4, 0.17, 8)),
    [pairs],
  )
  const rung = useMemo(() => new CylinderGeometry(0.1, 0.1, 1, 6).translate(0, 0.5, 0), [])
  const rungs = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!rungs.current) return
    const colors = chromatin.bases.map((base) => new Color(base.color))
    const middle = new Vector3()
    pairs.forEach((pair, i) => {
      middle.copy(pair.a).lerp(pair.b, 0.5)
      setSegment(rungs.current!, i * 2, pair.a, middle)
      setSegment(rungs.current!, i * 2 + 1, middle, pair.b)
      rungs.current!.setColorAt(i * 2, colors[pair.base])
      // The partner base is the one at the other end of the list: A with T, C with G.
      rungs.current!.setColorAt(i * 2 + 1, colors[3 - pair.base])
    })
    rungs.current.instanceMatrix.needsUpdate = true
    if (rungs.current.instanceColor) rungs.current.instanceColor.needsUpdate = true
  }, [pairs])

  useFrame(() => {
    // The pair nearest the middle, and the grooves either side of it.
    const pair = pairs[Math.floor(pairs.length / 2)]
    pin('pair', 0, (pair.a.y + pair.b.y) / 2, (pair.a.z + pair.b.z) / 2)
    pin('backbone', pairs[20].a.x, pairs[20].a.y, pairs[20].a.z)
    pin('major', 2.4, 0.2, DNA_RADIUS * 0.9)
    pin('minor', -1.6, 0.2, DNA_RADIUS * 0.9)
  })

  return (
    <>
      {strands.map((strand, i) => (
        <mesh key={i} geometry={strand}>
          <OrganelleMaterial color={DNA_COLOR} roughness={0.4} />
        </mesh>
      ))}
      <instancedMesh ref={rungs} args={[undefined, undefined, pairs.length * 2]} geometry={rung} frustumCulled={false}>
        <OrganelleMaterial color="#ffffff" />
      </instancedMesh>
    </>
  )
}

/** The nucleosome core particle, from its atomic coordinates. The DNA is always drawn atom by atom. */
function RealNucleosome() {
  const data = useStructure(nucleosomeEntry.id)
  const representation = useChromatinStore((state) => state.representation)
  const dna = useMemo(() => data?.chains.filter((chain) => chain.nucleic).map((chain) => chain.id), [data])
  const histones = useMemo(() => data?.chains.filter((chain) => !chain.nucleic).map((chain) => chain.id), [data])
  // The tip of the histone tail that reaches furthest from the disc.
  const tail = useMemo(() => {
    const tip = new Vector3()
    for (const chain of data?.chains ?? []) {
      if (chain.nucleic) continue
      for (let i = 0; i < chain.trace.length; i += 3) {
        if (Math.hypot(chain.trace[i], chain.trace[i + 1]) > Math.hypot(tip.x, tip.y)) tip.set(chain.trace[i], chain.trace[i + 1], chain.trace[i + 2])
      }
    }
    return tip.multiplyScalar(NM)
  }, [data])

  useFrame(() => {
    pin('dna', -3.6, -3.6, 1.5)
    pin('tail', tail.x, tail.y, tail.z)
    pin('octamer', 0.4, 0.6, 2.6)
  })

  if (!data) return null
  return (
    <>
      <StructureModel data={data} entry={nucleosomeEntry} representation="atoms" chains={dna} />
      <StructureModel data={data} entry={nucleosomeEntry} representation={representation} chains={histones} backboneRadius={0.14} />
    </>
  )
}

const matrix = new Matrix4()
const offset = new Vector3()
const ONE = new Vector3(1, 1, 1)

/** Draws each nucleosome as a spool: a histone core with two turns of DNA around it. */
function placeBeads(cores: InstancedMesh, wraps: InstancedMesh, beads: Bead[]) {
  beads.forEach(({ position, quaternion }, i) => {
    cores.setMatrixAt(i, matrix.compose(position, quaternion, ONE))
    for (const side of [-1, 1]) {
      offset.set(0, side * WRAP_OFFSET, 0).applyQuaternion(quaternion).add(position)
      wraps.setMatrixAt(i * 2 + (side < 0 ? 0 : 1), matrix.compose(offset, quaternion, ONE))
    }
  })
  cores.instanceMatrix.needsUpdate = true
  wraps.instanceMatrix.needsUpdate = true
}

function Spools({ count, cores, wraps }: { count: number; cores: RefObject<InstancedMesh | null>; wraps: RefObject<InstancedMesh | null> }) {
  // A ring about the y axis, to match the core.
  const turn = useMemo(() => new TorusGeometry(WRAP_RADIUS, DNA_RADIUS, 8, 28).rotateX(Math.PI / 2), [])
  return (
    <>
      <instancedMesh ref={cores} args={[undefined, undefined, count]} frustumCulled={false}>
        <cylinderGeometry args={[CORE_RADIUS, CORE_RADIUS, CORE_HEIGHT, 20]} />
        <OrganelleMaterial color={HISTONE_COLOR} />
      </instancedMesh>
      <instancedMesh ref={wraps} args={[undefined, undefined, count * 2]} geometry={turn} frustumCulled={false}>
        <OrganelleMaterial color={DNA_COLOR} roughness={0.4} />
      </instancedMesh>
    </>
  )
}

/** A rod of the DNA's thickness, for the linker between one nucleosome and the next. */
const useLinker = () => useMemo(() => new CylinderGeometry(DNA_RADIUS, DNA_RADIUS, 1, 8).translate(0, 0.5, 0), [])

/**
 * Nucleosomes along their DNA, with the marks on their tails. Open chromatin is spread
 * out and acetylated; closed chromatin is methylated, pushed together and bridged by HP1.
 */
function BeadString() {
  const cores = useRef<InstancedMesh>(null)
  const wraps = useRef<InstancedMesh>(null)
  const linkers = useRef<InstancedMesh>(null)
  const marks = useRef<InstancedMesh>(null)
  const bridges = useRef<InstancedMesh>(null)
  const linker = useLinker()
  const drawn = useRef({ compaction: 0, at: -1 })
  const colors = useMemo(() => chromatin.states.map((state) => new Color(state.markColor)), [])
  const scratch = useMemo(() => ({ point: new Vector3(), color: new Color(), size: new Vector3() }), [])

  useFrame((_, delta) => {
    if (!cores.current || !wraps.current || !linkers.current || !marks.current || !bridges.current) return
    const target = useChromatinStore.getState().state === 'heterochromatin' ? 1 : 0
    const compaction = MathUtils.damp(drawn.current.compaction, target, 3, Math.min(delta, 0.1))
    drawn.current.compaction = Math.abs(compaction - target) < 0.001 ? target : compaction
    const beads = beadString(BEADS, drawn.current.compaction)
    const middle = beads[(BEADS - 1) / 2]
    const next = beads[(BEADS + 1) / 2]
    pin('nucleosome', middle.position.x, middle.position.y + NUCLEOSOME_DIAMETER / 2, middle.position.z)
    pin('linker', (middle.position.x + next.position.x) / 2, (middle.position.y + next.position.y) / 2, (middle.position.z + next.position.z) / 2)
    pin('mark', beads[6].position.x + 6.2, beads[6].position.y, beads[6].position.z)
    pin('hp1', (beads[9].position.x + beads[11].position.x) / 2, beads[9].position.y, beads[9].position.z + 4.5)
    if (drawn.current.at === drawn.current.compaction) return
    drawn.current.at = drawn.current.compaction

    placeBeads(cores.current, wraps.current, beads)
    scratch.color.copy(colors[0]).lerp(colors[1], drawn.current.compaction)
    beads.forEach(({ position, quaternion }, i) => {
      if (i + 1 < BEADS) setSegment(linkers.current!, i, position, beads[i + 1].position)
      // Four tails reach out past the DNA, each carrying a mark.
      for (let k = 0; k < 4; k++) {
        const angle = Math.PI / 4 + (k * Math.PI) / 2
        scratch.point.set(6.2 * Math.cos(angle), 0, 6.2 * Math.sin(angle)).applyQuaternion(quaternion).add(position)
        marks.current!.setMatrixAt(i * 4 + k, matrix.makeTranslation(scratch.point))
        marks.current!.setColorAt(i * 4 + k, scratch.color)
      }
      // HP1 binds the methyl mark and links each nucleosome to the next but one.
      if (i + 2 < BEADS) {
        scratch.point.copy(position).lerp(beads[i + 2].position, 0.5)
        scratch.point.z += 4.5
        bridges.current!.setMatrixAt(i, matrix.compose(scratch.point, quaternion, scratch.size.setScalar(drawn.current.compaction ** 2)))
      }
    })
    for (const mesh of [linkers.current, marks.current, bridges.current]) mesh.instanceMatrix.needsUpdate = true
    if (marks.current.instanceColor) marks.current.instanceColor.needsUpdate = true
  })

  return (
    <>
      <Spools count={BEADS} cores={cores} wraps={wraps} />
      <instancedMesh ref={linkers} args={[undefined, undefined, BEADS - 1]} geometry={linker} frustumCulled={false}>
        <OrganelleMaterial color={DNA_COLOR} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={marks} args={[undefined, undefined, BEADS * 4]} frustumCulled={false}>
        <icosahedronGeometry args={[0.95, 1]} />
        <OrganelleMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={bridges} args={[undefined, undefined, BEADS - 2]} frustumCulled={false}>
        <capsuleGeometry args={[1.7, 4.5, 4, 10]} />
        <OrganelleMaterial color={HP1_COLOR} />
      </instancedMesh>
    </>
  )
}

/** The string of nucleosomes coiled into a fibre 30 nm thick. */
function Fibre() {
  const beads = useMemo(() => solenoid(16), [])
  const cores = useRef<InstancedMesh>(null)
  const wraps = useRef<InstancedMesh>(null)
  const linkers = useRef<InstancedMesh>(null)
  const linker = useLinker()

  useLayoutEffect(() => {
    if (!cores.current || !wraps.current || !linkers.current) return
    placeBeads(cores.current, wraps.current, beads)
    for (let i = 0; i + 1 < beads.length; i++) setSegment(linkers.current, i, beads[i].position, beads[i + 1].position)
    linkers.current.instanceMatrix.needsUpdate = true
  }, [beads])

  useFrame(() => {
    pin('fibre', 0, SOLENOID.radius + NUCLEOSOME_DIAMETER / 2, 0)
    const one = beads[beads.length / 2 + 8].position
    pin('nucleosome', one.x, one.y, one.z + NUCLEOSOME_DIAMETER / 2)
  })

  return (
    <>
      <Spools count={beads.length} cores={cores} wraps={wraps} />
      <instancedMesh ref={linkers} args={[undefined, undefined, beads.length - 1]} geometry={linker} frustumCulled={false}>
        <OrganelleMaterial color={DNA_COLOR} roughness={0.4} />
      </instancedMesh>
    </>
  )
}

/** The fibre drawn out into loops, with a ring of SMC proteins closing the base of each. */
function Loops() {
  const { points, bases } = useMemo(() => loopPath(20), [])
  const fibre = useMemo(() => new TubeGeometry(new CatmullRomCurve3(points, false, 'catmullrom', 0.5), points.length * 6, FIBRE_RADIUS, 8), [points])
  const rings = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!rings.current) return
    const quaternion = new Quaternion()
    bases.forEach(({ at, out }, i) => rings.current!.setMatrixAt(i, matrix.compose(at, quaternion.setFromUnitVectors(Z_AXIS, out), ONE)))
    rings.current.instanceMatrix.needsUpdate = true
  }, [bases])

  useFrame(() => {
    const { at, out } = bases[bases.length / 2]
    pin('loop', at.x + out.x * LOOP_LENGTH, at.y + out.y * LOOP_LENGTH, at.z + out.z * LOOP_LENGTH)
    const ring = bases[bases.length / 2 + 3]
    pin('ring', ring.at.x, ring.at.y, ring.at.z)
  })

  return (
    <>
      <mesh geometry={fibre}>
        <OrganelleMaterial color={CHROMOSOME_COLOR} />
      </mesh>
      <instancedMesh ref={rings} args={[undefined, undefined, bases.length]} frustumCulled={false}>
        <torusGeometry args={[36, 7, 8, 24]} />
        <OrganelleMaterial color={RING_COLOR} />
      </instancedMesh>
    </>
  )
}

const LOOPS_PER_CHROMATID = 420

/** Two sister chromatids joined at the centromere, each studded with the ends of its packed loops. */
function MitoticChromosome() {
  const { halfLength, centromereY } = CHROMATID
  const chromatids = useMemo(
    () =>
      [-1, 1].map((side) => {
        const profile = Array.from({ length: 90 }, (_, i) => {
          const y = -halfLength + (2 * halfLength * i) / 89
          return new Vector2(chromatidRadius(y), y)
        })
        const geometry = new LatheGeometry(profile, 36)
        const position = geometry.attributes.position
        for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + side * chromatidOffset(position.getY(i)))
        geometry.computeVertexNormals()
        return geometry
      }),
    [halfLength],
  )
  const bumps = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!bumps.current) return
    const rng = mulberry32(31)
    let n = 0
    for (const side of [-1, 1]) {
      for (let i = 0; i < LOOPS_PER_CHROMATID; i++) {
        const y = (rng() * 2 - 1) * (halfLength - 120)
        const angle = rng() * Math.PI * 2
        const radius = chromatidRadius(y) - 22
        bumps.current.setMatrixAt(n++, matrix.makeTranslation(side * chromatidOffset(y) + radius * Math.cos(angle), y, radius * Math.sin(angle)))
      }
    }
    bumps.current.instanceMatrix.needsUpdate = true
  }, [halfLength])

  const waist = chromatidOffset(centromereY) + chromatidRadius(centromereY)
  useFrame(() => {
    pin('chromatid', chromatidOffset(-1200) + chromatidRadius(-1200), -1200, 0)
    pin('centromere', 0, centromereY, chromatidRadius(centromereY))
    pin('kinetochore', -waist - 30, centromereY, 0)
    pin('cohesin', 0, centromereY - 340, chromatidOffset(centromereY - 340) * 0.62)
  })

  return (
    <>
      {chromatids.map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow>
          <OrganelleMaterial color={CHROMOSOME_COLOR} />
        </mesh>
      ))}
      <instancedMesh ref={bumps} args={[undefined, undefined, LOOPS_PER_CHROMATID * 2]} frustumCulled={false}>
        <icosahedronGeometry args={[62, 1]} />
        <OrganelleMaterial color={CHROMOSOME_COLOR} />
      </instancedMesh>
      {/* A kinetochore on the outer face of each sister, where the spindle attaches. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (waist + 14), centromereY, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[190, 190, 60, 28]} />
          <OrganelleMaterial color="#ffd84d" />
        </mesh>
      ))}
      {/* Cohesin rings around both sisters, either side of the centromere. */}
      {[-340, -190, 190, 340].map((dy) => (
        <mesh key={dy} position={[0, centromereY + dy, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[chromatidOffset(centromereY + dy) * 0.62, 24, 8, 32]} />
          <OrganelleMaterial color={RING_COLOR} />
        </mesh>
      ))}
    </>
  )
}

const LEVELS: Record<LevelId, () => React.JSX.Element | null> = {
  dna: DoubleHelix,
  nucleosome: RealNucleosome,
  beads: BeadString,
  fibre: Fibre,
  loops: Loops,
  chromosome: MitoticChromosome,
}

/**
 * How DNA is packed, level by level, from the double helix to a mitotic chromosome: a
 * zoom out by a factor of five hundred. The nucleosome is drawn from an experimentally
 * determined structure.
 */
export function ChromatinScene() {
  const gl = useThree((state) => state.gl)
  const world = useRef<Group>(null)
  const groups = useRef<Partial<Record<LevelId, Group | null>>>({})

  // The wheel zooms the world rather than moving the camera.
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      chromatinClock.target = MathUtils.clamp(chromatinClock.target + event.deltaY * 0.0022, Math.log(NARROWEST), Math.log(WIDEST))
    }
    gl.domElement.addEventListener('wheel', onWheel, { passive: true })
    return () => gl.domElement.removeEventListener('wheel', onWheel)
  }, [gl])

  // Runs before the levels' own frames, so that they pin their labels at this frame's scale.
  useFrame((_, delta) => {
    if (!world.current) return
    chromatinClock.logWidth = MathUtils.damp(chromatinClock.logWidth, chromatinClock.target, 3.2, Math.min(delta, 0.1))
    const width = chromatinField()
    world.current.scale.setScalar(VIEW_UNITS / width)
    const current = levelAt(width).id
    for (const level of chromatin.levels) {
      const group = groups.current[level.id]
      if (group) group.visible = level.id === current
    }
  }, -1)

  return (
    <group ref={world}>
      {chromatin.levels.map(({ id }) => {
        const Level = LEVELS[id]
        return (
          <group
            key={id}
            ref={(group) => {
              groups.current[id] = group
            }}
            visible={false}
          >
            <Level />
          </group>
        )
      })}
    </group>
  )
}

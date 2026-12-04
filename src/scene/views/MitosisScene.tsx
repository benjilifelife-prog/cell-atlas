import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, type InstancedMesh, Matrix4, type Mesh, type MeshStandardMaterial, Vector3 } from 'three'
import { create } from 'zustand'
import { type ExperimentId, mitosis, stageProgress } from '../../data/mitosis'
import { useAtlasStore } from '../../state/useAtlasStore'
import { motionTime } from '../motion'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { detailPalette, palette } from '../palette'
import { anchorPosition } from '../screenAnchors'
import { CHROMOSOMES, DAUGHTER_NUCLEUS_RADIUS, mitosisAt, type MitosisState, outlineRadius, timeLimit } from './mitosisModel'
import { setSegment } from './segments'

/** Seconds for the whole timeline at normal speed. */
const DURATION = 48
const MAX_MICROTUBULES = 96
// The cell outline is a surface of revolution about the spindle axis, rebuilt as it changes shape.
const ALONG = 64
const AROUND = 40
const CHROMOSOME_COLOR = '#9d8cff'
const KIND_COLORS = new Map(mitosis.microtubuleKinds.map((kind) => [kind.id, new Color(kind.color)]))
// Marks on each kinetochore microtubule that ride its lattice toward the pole.
const SPECKLES_PER_MICROTUBULE = 2
const MAX_SPECKLES = CHROMOSOMES * 2 * SPECKLES_PER_MICROTUBULE
/** Fraction of a microtubule's length a speckle travels each second. */
const FLUX_SPEED = 0.1

interface MitosisControls {
  playing: boolean
  /** Cytokinesis regresses, leaving one cell with two nuclei. */
  fails: boolean
  /** A fault in the spindle that the checkpoint answers by holding the cell in metaphase. */
  experiment: ExperimentId | null
  set: (change: Partial<Pick<MitosisControls, 'playing' | 'fails' | 'experiment'>>) => void
}
export const useMitosisStore = create<MitosisControls>((set) => ({ playing: true, fails: false, experiment: null, set: (change) => set(change) }))

/** Where the timeline is (0 to 1) and what the panel needs to know about the cell there. */
export const mitosisClock = { t: 0, ring: 0, arrested: false, unattached: false }

function createOutline(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array((ALONG + 1) * (AROUND + 1) * 3), 3))
  const index: number[] = []
  for (let i = 0; i < ALONG; i++) {
    for (let j = 0; j < AROUND; j++) {
      const a = i * (AROUND + 1) + j
      const b = a + AROUND + 1
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  geometry.setIndex(index)
  return geometry
}

function shapeOutline(geometry: BufferGeometry, state: MitosisState) {
  const position = geometry.attributes.position as BufferAttribute
  const halfLength = state.separation / 2 + state.lobeRadius
  for (let i = 0; i <= ALONG; i++) {
    // Closer spacing toward the two ends, where the surface curves most.
    const x = -halfLength * Math.cos((Math.PI * i) / ALONG)
    const radius = outlineRadius(state, x)
    for (let j = 0; j <= AROUND; j++) {
      const angle = (j / AROUND) * Math.PI * 2
      position.setXYZ(i * (AROUND + 1) + j, x, radius * Math.cos(angle) * state.flatness, radius * Math.sin(angle))
    }
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}

/**
 * A cell dividing: chromosomes condense and line up, the spindle pulls sister chromatids
 * apart, and a ring of actin and myosin pinches the cell in two. Driven by a timeline
 * that the panel can play, pause and scrub.
 */
export function MitosisScene() {
  const outline = useMemo(createOutline, [])
  const rod = useMemo(() => new CylinderGeometry(0.032, 0.032, 1, 5).translate(0, 0.5, 0), [])
  const membrane = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  const envelope = useRef<Mesh>(null)
  const daughters = [useRef<Mesh>(null), useRef<Mesh>(null)]
  const poles = [useRef<Mesh>(null), useRef<Mesh>(null)]
  const chromatids = useRef<InstancedMesh>(null)
  const kinetochores = useRef<InstancedMesh>(null)
  const microtubules = useRef<InstancedMesh>(null)
  const speckles = useRef<InstancedMesh>(null)
  const drawn = useRef('')
  const latest = useRef<MitosisState | null>(null)
  const scratch = useMemo(() => ({ matrix: new Matrix4(), scale: new Vector3() }), [])

  useFrame((_, delta) => {
    const { playing, fails, experiment, set } = useMitosisStore.getState()
    const limit = timeLimit({ experiment })
    if (playing && useAtlasStore.getState().motion) mitosisClock.t += Math.min(delta, 0.1) / DURATION
    if (mitosisClock.t >= limit) {
      mitosisClock.t = limit
      if (playing && limit >= 1) set({ playing: false })
    }
    if (!chromatids.current || !kinetochores.current || !microtubules.current || !speckles.current) return

    // Poleward flux: specks on the kinetochore microtubules drift from the kinetochore to
    // the pole for as long as the spindle stands, whether or not the timeline is moving.
    const fluxing = stageProgress('metaphase', mitosisClock.t) > 0 && stageProgress('anaphase', mitosisClock.t) < 1
    let speck = 0
    if (fluxing && latest.current) {
      latest.current.microtubules.forEach(({ minus, plus, kind }, i) => {
        if (kind !== 'kinetochore' || speck >= MAX_SPECKLES) return
        for (let k = 0; k < SPECKLES_PER_MICROTUBULE; k++) {
          const along = (motionTime.value * FLUX_SPEED + i * 0.37 + k / SPECKLES_PER_MICROTUBULE) % 1
          speckles.current!.setMatrixAt(speck++, scratch.matrix.makeTranslation(scratch.scale.copy(plus).lerp(minus, along)))
        }
      })
    }
    speckles.current.count = speck
    speckles.current.instanceMatrix.needsUpdate = true

    const key = `${mitosisClock.t}:${fails}:${experiment}`
    if (key === drawn.current) return
    drawn.current = key
    const state = mitosisAt(mitosisClock.t, { fails, experiment })
    latest.current = state
    mitosisClock.ring = state.ring
    mitosisClock.arrested = state.arrested
    mitosisClock.unattached = state.unattached !== undefined

    shapeOutline(outline, state)

    if (ring.current) {
      ring.current.visible = state.ring > 0.02
      ring.current.scale.set(state.furrowRadius * 0.97, state.furrowRadius * 0.97 * state.flatness, 1)
      ;(ring.current.material as MeshStandardMaterial).opacity = state.ring
    }
    if (envelope.current) {
      envelope.current.visible = state.envelope > 0.01
      ;(envelope.current.material as MeshStandardMaterial).opacity = 0.32 * state.envelope
    }
    daughters.forEach((daughter, i) => {
      if (!daughter.current) return
      daughter.current.visible = state.daughterEnvelope > 0.01
      daughter.current.position.copy(state.nuclei[i])
      ;(daughter.current.material as MeshStandardMaterial).opacity = 0.32 * state.daughterEnvelope
    })
    poles.forEach((pole, i) => pole.current?.position.copy(state.poles[i]))

    state.chromatids.forEach((chromatid, i) => {
      scratch.scale.set(chromatid.thickness, chromatid.length, chromatid.thickness)
      chromatids.current!.setMatrixAt(i, scratch.matrix.compose(chromatid.position, chromatid.quaternion, scratch.scale))
      // Kinetochores are only distinct on a condensed chromosome.
      const size = chromatid.thickness > 0.85 ? 1 : 0
      kinetochores.current!.setMatrixAt(i, scratch.matrix.makeScale(size, size, size).setPosition(chromatid.kinetochore))
    })
    chromatids.current.instanceMatrix.needsUpdate = true
    kinetochores.current.instanceMatrix.needsUpdate = true

    const count = Math.min(state.microtubules.length, MAX_MICROTUBULES)
    for (let i = 0; i < count; i++) {
      const { minus, plus, kind } = state.microtubules[i]
      setSegment(microtubules.current, i, minus, plus)
      microtubules.current.setColorAt(i, KIND_COLORS.get(kind)!)
    }
    microtubules.current.count = count
    microtubules.current.instanceMatrix.needsUpdate = true
    if (microtubules.current.instanceColor) microtubules.current.instanceColor.needsUpdate = true

    // Points for the labels drawn over the scene.
    anchorPosition('mitosis:pole').copy(state.poles[1])
    anchorPosition('mitosis:chromosomes').copy(state.chromatids[0].position)
    anchorPosition('mitosis:ring').set(0, state.furrowRadius * state.flatness, 0)
    if (state.unattached) anchorPosition('mitosis:unattached').copy(state.unattached)
  })

  return (
    <>
      <mesh ref={membrane} geometry={outline} renderOrder={10}>
        <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.4} roughness={0.25} side={DoubleSide} film />
      </mesh>
      {/* The contractile ring lies in the plane of division, around the spindle axis. */}
      <group rotation-y={Math.PI / 2}>
        <mesh ref={ring} visible={false}>
          <torusGeometry args={[1, 0.05, 10, 64]} />
          <OrganelleMaterial color={detailPalette.actin} opacity={0.99} />
        </mesh>
      </group>
      <mesh ref={envelope}>
        <sphereGeometry args={[3, 40, 28]} />
        <OrganelleMaterial color={palette.nucleus} opacity={0.32} side={DoubleSide} />
      </mesh>
      {daughters.map((daughter, i) => (
        <mesh key={i} ref={daughter} visible={false}>
          <sphereGeometry args={[DAUGHTER_NUCLEUS_RADIUS, 32, 24]} />
          <OrganelleMaterial color={palette.nucleus} opacity={0.32} side={DoubleSide} />
        </mesh>
      ))}
      {poles.map((pole, i) => (
        <mesh key={i} ref={pole} castShadow>
          <icosahedronGeometry args={[0.28, 2]} />
          <OrganelleMaterial color={palette.centrosome} />
        </mesh>
      ))}
      <instancedMesh ref={chromatids} args={[undefined, undefined, CHROMOSOMES * 2]} frustumCulled={false} castShadow>
        <capsuleGeometry args={[0.13, 0.85, 4, 10]} />
        <OrganelleMaterial color={CHROMOSOME_COLOR} />
      </instancedMesh>
      <instancedMesh ref={kinetochores} args={[undefined, undefined, CHROMOSOMES * 2]} frustumCulled={false}>
        <icosahedronGeometry args={[0.075, 1]} />
        <OrganelleMaterial color="#ffd84d" />
      </instancedMesh>
      <instancedMesh ref={microtubules} args={[undefined, undefined, MAX_MICROTUBULES]} geometry={rod} frustumCulled={false}>
        {/* White, so that each microtubule's own colour shows unchanged. */}
        <OrganelleMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={speckles} args={[undefined, undefined, MAX_SPECKLES]} frustumCulled={false}>
        <icosahedronGeometry args={[0.06, 1]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
    </>
  )
}

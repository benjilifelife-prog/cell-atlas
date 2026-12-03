import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import { effectOf, lab } from '../../labs/labData'
import { createMicrotubule, stepMicrotubule } from '../../labs/microtubuleModel'
import { labReadout, useLabStore } from '../../labs/useLabStore'
import { useAtlasStore } from '../../state/useAtlasStore'
import { mergeParts } from '../geometry/parametric'
import { mulberry32 } from '../geometry/seededRandom'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'

const COUNT = 7
const MAX_ROWS = lab.microtubule.model.maxLength
/** Length of one row of tubulin along the microtubule, in this scene. */
const ROW = 0.07
const ORIGIN = new Vector3(-1.45, 0, 0)
const SPREAD = 0.44
const TRACE_EVERY = 0.1
const TRACE_LENGTH = 300

const [CAP, LATTICE, SHRINKING] = lab.microtubule.legend.map((entry) => new Color(entry.color))
const Z_AXIS = new Vector3(0, 0, 1)
const HIDDEN = new Matrix4().makeScale(0, 0, 0)

/** One row of the microtubule wall: a ring of thirteen tubulins around the x axis. */
function createRow() {
  return mergeParts(
    Array.from({ length: 13 }, (_, i) => {
      const angle = (i / 13) * Math.PI * 2
      return new SphereGeometry(0.02, 8, 6).translate(0, 0.045 * Math.cos(angle), 0.045 * Math.sin(angle))
    }),
  )
}

/**
 * Microtubules growing out from a centrosome and showing dynamic instability: steady
 * growth under a GTP cap, sudden catastrophe, rapid shrinking, occasional rescue.
 */
export function MicrotubuleLab() {
  const mesh = useRef<InstancedMesh>(null)
  const row = useMemo(createRow, [])
  const sim = useMemo(
    () => ({
      microtubules: Array.from({ length: COUNT }, createMicrotubule),
      rng: mulberry32(11),
      time: 0,
      sinceTrace: 0,
      catastrophes: [] as number[],
    }),
    [],
  )
  // Each microtubule's direction, fanned out from the centrosome.
  const frames = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const angle = SPREAD * ((i / (COUNT - 1)) * 2 - 1)
        return {
          direction: new Vector3(Math.cos(angle), Math.sin(angle), 0),
          rotation: new Quaternion().setFromAxisAngle(Z_AXIS, angle),
        }
      }),
    [],
  )
  const scratch = useMemo(() => ({ matrix: new Matrix4(), position: new Vector3(), scale: new Vector3() }), [])

  useFrame((_, delta) => {
    if (!mesh.current) return
    const { tubulin, hydrolysis, microtubuleDrug } = useLabStore.getState()
    const dt = useAtlasStore.getState().motion ? Math.min(delta, 0.05) : 0
    const conditions = { tubulin, hydrolysis, effect: effectOf(lab.microtubule.drugs, microtubuleDrug) }

    sim.time += dt
    sim.microtubules.forEach((mt, m) => {
      if (dt > 0 && stepMicrotubule(mt, conditions, dt, sim.rng) === 'catastrophe') sim.catastrophes.push(sim.time)

      const { direction, rotation } = frames[m]
      const rows = mt.wait > 0 ? 0 : Math.floor(mt.length)
      for (let i = 0; i < MAX_ROWS; i++) {
        const index = m * MAX_ROWS + i
        if (i >= rows) {
          mesh.current!.setMatrixAt(index, HIDDEN)
          continue
        }
        const fromTip = rows - 1 - i
        // The last rows of a shrinking microtubule peel outward.
        const peeling = !mt.growing && fromTip < 3
        const width = peeling ? 1.7 - fromTip * 0.2 : 1
        scratch.position.copy(ORIGIN).addScaledVector(direction, (i + 0.5) * ROW)
        mesh.current!.setMatrixAt(index, scratch.matrix.compose(scratch.position, rotation, scratch.scale.set(1, width, width)))
        mesh.current!.setColorAt(index, peeling ? SHRINKING : mt.growing && fromTip < mt.cap ? CAP : LATTICE)
      }
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true

    // Measurements for the panel.
    sim.catastrophes = sim.catastrophes.filter((at) => at > sim.time - 60)
    // A microtubule counts as growing only if it is present and tubulin is actually being added.
    const supply = tubulin * (conditions.effect.tubulinFactor ?? 1) > lab.microtubule.model.criticalConcentration
    const growing = sim.microtubules.filter((mt) => supply && mt.wait <= 0 && mt.growing && mt.length < MAX_ROWS)
    labReadout.microtubule = {
      meanLength: (sim.microtubules.reduce((sum, mt) => sum + (mt.wait > 0 ? 0 : mt.length), 0) / COUNT) * 8,
      growing: growing.length / COUNT,
      catastrophesPerMinute: sim.catastrophes.length / COUNT / (Math.min(sim.time, 60) / 60 || 1),
    }
    sim.sinceTrace += dt
    if (sim.sinceTrace >= TRACE_EVERY) {
      sim.sinceTrace = 0
      labReadout.lengthTrace.push(sim.microtubules[3].length / MAX_ROWS)
      if (labReadout.lengthTrace.length > TRACE_LENGTH) labReadout.lengthTrace.shift()
    }
  })

  return (
    <>
      <mesh position={ORIGIN}>
        <icosahedronGeometry args={[0.14, 3]} />
        <OrganelleMaterial color={palette.centrosome} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, COUNT * MAX_ROWS]} geometry={row} frustumCulled={false}>
        {/* White, so that each row's own colour shows unchanged. */}
        <OrganelleMaterial color="#ffffff" />
      </instancedMesh>
    </>
  )
}

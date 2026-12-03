import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Matrix4 } from 'three'
import { createNetwork, freeMonomers, stepNetwork, SUBUNIT, tipOf } from '../../labs/actinModel'
import { effectOf, lab } from '../../labs/labData'
import { labReadout, useLabStore } from '../../labs/useLabStore'
import { useAtlasStore } from '../../state/useAtlasStore'
import { mulberry32 } from '../geometry/seededRandom'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'

const MAX_SUBUNITS = 3200
const MAX_MARKERS = lab.actin.model.maxFilaments + 8
/** Where the membrane is drawn. The view travels with it, so the network streams backward. */
const MEMBRANE_X = 1.15

const [ATP, ADP_PI, ADP, ARP, CAPPED] = lab.actin.legend.map((entry) => new Color(entry.color))
const { atpSubunits, adpPiSubunits } = lab.actin.model

/**
 * The actin network at a cell's leading edge. Filaments grow at their barbed ends
 * against the membrane, branch through Arp2/3, get capped, and are taken apart from
 * their old ends. Subunits are coloured by the nucleotide they carry.
 */
export function ActinLab() {
  const subunits = useRef<InstancedMesh>(null)
  const branches = useRef<InstancedMesh>(null)
  const caps = useRef<InstancedMesh>(null)
  const sim = useMemo(() => ({ network: createNetwork(), rng: mulberry32(13), speed: 0 }), [])
  const matrix = useMemo(() => new Matrix4(), [])

  useFrame((_, delta) => {
    if (!subunits.current || !branches.current || !caps.current) return
    const { actin, regulators, actinDrug } = useLabStore.getState()
    const dt = useAtlasStore.getState().motion ? Math.min(delta, 0.05) : 0
    const { network } = sim

    const before = network.edge
    if (dt > 0) {
      stepNetwork(network, { actin, regulators, effect: effectOf(lab.actin.drugs, actinDrug) }, dt, sim.rng)
      // Smoothed speed of the membrane, converted to nm/s (one subunit adds 2.75 nm).
      sim.speed += ((((network.edge - before) / dt / SUBUNIT) * 2.75 - sim.speed) * dt) / 1.5
    }
    const shift = MEMBRANE_X - network.edge

    let drawn = 0
    let branchCount = 0
    let capCount = 0
    for (const f of network.filaments) {
      const cos = Math.cos(f.angle)
      const sin = Math.sin(f.angle)
      const count = Math.floor(f.length)
      for (let i = 0; i < count && drawn < MAX_SUBUNITS; i++) {
        subunits.current.setMatrixAt(drawn, matrix.makeTranslation(f.x + cos * i * SUBUNIT + shift, f.y + sin * i * SUBUNIT, 0))
        // Age runs back from the barbed end: ATP, then ADP with phosphate still bound, then ADP.
        const fromTip = count - 1 - i
        subunits.current.setColorAt(drawn, fromTip < atpSubunits ? ATP : fromTip < adpPiSubunits ? ADP_PI : ADP)
        drawn++
      }
      if (f.branch && branchCount < MAX_MARKERS) branches.current.setMatrixAt(branchCount++, matrix.makeTranslation(f.x + shift, f.y, 0))
      if (f.capped && capCount < MAX_MARKERS) {
        const tip = tipOf(f)
        caps.current.setMatrixAt(capCount++, matrix.makeTranslation(tip.x + shift, tip.y, 0))
      }
    }
    for (const [mesh, count] of [
      [subunits.current, drawn],
      [branches.current, branchCount],
      [caps.current, capCount],
    ] as const) {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
    }
    if (subunits.current.instanceColor) subunits.current.instanceColor.needsUpdate = true

    labReadout.actin = { edgeSpeed: Math.max(0, sim.speed), filaments: network.filaments.length, freeMonomers: freeMonomers(network) }
  })

  return (
    <>
      <instancedMesh ref={subunits} args={[undefined, undefined, MAX_SUBUNITS]} frustumCulled={false}>
        <icosahedronGeometry args={[0.021, 0]} />
        <OrganelleMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={branches} args={[undefined, undefined, MAX_MARKERS]} frustumCulled={false}>
        <icosahedronGeometry args={[0.042, 1]} />
        <OrganelleMaterial color={`#${ARP.getHexString()}`} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, MAX_MARKERS]} frustumCulled={false}>
        <icosahedronGeometry args={[0.034, 1]} />
        <OrganelleMaterial color={`#${CAPPED.getHexString()}`} />
      </instancedMesh>
      {/* The plasma membrane, edge-on, being pushed to the right. */}
      <mesh position={[MEMBRANE_X + 0.05, 0, 0]}>
        <boxGeometry args={[0.07, 2.6, 0.5]} />
        <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.55} />
      </mesh>
    </>
  )
}

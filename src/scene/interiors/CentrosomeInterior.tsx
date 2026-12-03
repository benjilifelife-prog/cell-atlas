import { useMemo } from 'react'
import { CylinderGeometry, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { mergeParts } from '../geometry/parametric'
import { rods } from '../geometry/section'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  centriole: '#9fb0cc',
  ringComplex: '#ffd98a',
}

const CENTRIOLE_LENGTH = 0.9
const PCM_RADIUS = 0.95
const MOTHER = new Vector3(-0.22, 0.12, 0)

/** A centriole along y: nine triplets of short microtubules set in a pinwheel. */
function centriole() {
  const blades = Array.from({ length: 9 }, (_, blade) => {
    const angle = (blade / 9) * Math.PI * 2
    const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle))
    const tangent = new Vector3(-Math.sin(angle), 0, Math.cos(angle))
    return [0, 1, 2].map((tubule) => {
      const at = outward.clone().multiplyScalar(0.2 + tubule * 0.045).addScaledVector(tangent, tubule * 0.04)
      return new CylinderGeometry(0.035, 0.035, CENTRIOLE_LENGTH, 8).translate(at.x, 0, at.z)
    })
  })
  return mergeParts(blades.flat())
}

// Microtubules grow outward from ring complexes held in the pericentriolar material.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const growthDirections = Array.from({ length: 12 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 12
  const ring = Math.sqrt(1 - y * y)
  return new Vector3(ring * Math.cos(i * GOLDEN_ANGLE), y, ring * Math.sin(i * GOLDEN_ANGLE))
})
const ringComplexes = growthDirections.map((direction) => direction.clone().multiplyScalar(PCM_RADIUS * 0.8))

const slots: Slots = {
  centriole: [MOTHER.clone().setZ(0.4), new Vector3(0.45, -0.4, 0.4)],
  'pericentriolar-material': [new Vector3(0.55, 0.5, 0.45), new Vector3(-0.6, -0.45, 0.45)],
}

/**
 * The centrosome: a mother and a daughter centriole at right angles, in a cloud of
 * pericentriolar material from which microtubules grow.
 */
export function CentrosomeInterior({ focus }: { focus: FocusTarget }) {
  const barrel = useMemo(centriole, [])
  const microtubules = useMemo(
    () =>
      rods(
        growthDirections.map((direction) => [
          direction.clone().multiplyScalar(PCM_RADIUS * 0.8),
          direction.clone().multiplyScalar(1.7),
        ]),
        0.035,
      ),
    [],
  )

  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.2}>
      <mesh geometry={barrel} position={MOTHER} castShadow>
        <OrganelleMaterial color={colors.centriole} />
      </mesh>
      {/* The daughter lies at a right angle to the mother, near its base. */}
      <mesh geometry={barrel} position={[0.45, -0.4, 0]} rotation-z={Math.PI / 2} scale={0.85} castShadow>
        <OrganelleMaterial color={colors.centriole} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[PCM_RADIUS, 4]} />
        <OrganelleMaterial color={palette.centrosome} opacity={0.1} />
      </mesh>
      <mesh geometry={microtubules}>
        <OrganelleMaterial color={palette.cytoskeleton} />
      </mesh>
      <InstancedSpheres points={ringComplexes} radius={0.075} color={colors.ringComplex} />
    </InteriorStage>
  )
}

import { DoubleSide } from 'three'
import type { MitochondrionInterior } from '../geometry/mitochondrion'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { mitochondrionPalette as colors } from '../palette'

/**
 * A mitochondrion cut in half along its length. From the outside in: outer membrane,
 * intermembrane space, inner membrane folded into cristae, and the matrix with its DNA
 * and granules. ATP synthase heads line the edges of the cristae.
 */
export function MitochondrionModel({ parts }: { parts: MitochondrionInterior }) {
  return (
    <>
      <mesh geometry={parts.outerMembrane} receiveShadow>
        <OrganelleMaterial color={colors.outerMembrane} side={DoubleSide} />
      </mesh>
      <mesh geometry={parts.matrixWall} receiveShadow>
        <OrganelleMaterial color={colors.matrix} roughness={0.8} side={DoubleSide} />
      </mesh>

      {/* The cut face: the three layers of the envelope in cross-section. */}
      <mesh geometry={parts.outerMembraneCut}>
        <OrganelleMaterial color={colors.outerMembraneCut} side={DoubleSide} />
      </mesh>
      <mesh geometry={parts.intermembraneSpaceCut}>
        <OrganelleMaterial color={colors.intermembraneSpace} side={DoubleSide} />
      </mesh>
      <mesh geometry={parts.innerMembraneCut}>
        <OrganelleMaterial color={colors.innerMembrane} side={DoubleSide} />
      </mesh>

      <mesh geometry={parts.cristae} castShadow receiveShadow>
        <OrganelleMaterial color={colors.innerMembrane} />
      </mesh>
      <mesh geometry={parts.nucleoids}>
        <OrganelleMaterial color={colors.mtDna} />
      </mesh>
      <InstancedSpheres points={parts.atpSynthaseHeads} radius={0.012} color={colors.atpSynthase} />
      <InstancedSpheres points={parts.matrixGranules} radius={0.008} color={colors.granule} drift={0.006} />
    </>
  )
}

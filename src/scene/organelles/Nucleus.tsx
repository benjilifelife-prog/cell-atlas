import { useMemo } from 'react'
import { DoubleSide, type Texture } from 'three'
import { NUCLEUS } from '../cellLayout'
import { CUT_PHI_LENGTH, CUT_PHI_START } from '../geometry/cellShape'
import { createChromatinTexture } from '../geometry/chromatinTexture'
import { detailPalette, palette } from '../palette'
import { Selectable } from '../Selectable'
import { NuclearPores } from './NuclearPores'
import { OrganelleMaterial } from './OrganelleMaterial'

/** Flat face closing one side of the cutaway, showing the chromatin in cross-section. */
function CutFace({ thetaStart, rotationY, texture }: { thetaStart: number; rotationY: number; texture: Texture }) {
  return (
    <mesh rotation-y={rotationY} receiveShadow>
      <circleGeometry args={[NUCLEUS.radius, 64, thetaStart, Math.PI]} />
      <meshStandardMaterial
        map={texture}
        emissive={detailPalette.nucleoplasm}
        emissiveIntensity={0.06}
        roughness={0.85}
        side={DoubleSide}
      />
    </mesh>
  )
}

export function Nucleus() {
  const { center, radius } = NUCLEUS
  const chromatin = useMemo(() => createChromatinTexture(), [])

  return (
    <Selectable id="nucleus" center={center.toArray()} radius={radius * 1.1}>
      <group position={center}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[radius, 64, 48, CUT_PHI_START, CUT_PHI_LENGTH]} />
          <OrganelleMaterial color={palette.nucleus} side={DoubleSide} />
        </mesh>
        {/* The window removes the +x/+z quadrant, leaving one face in the z=0 plane and one in x=0. */}
        <CutFace thetaStart={-Math.PI / 2} rotationY={0} texture={chromatin} />
        <CutFace thetaStart={Math.PI / 2} rotationY={Math.PI / 2} texture={chromatin} />
        <NuclearPores />
      </group>
    </Selectable>
  )
}

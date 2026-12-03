import { DoubleSide } from 'three'
import { NUCLEUS } from '../cellLayout'
import { CUT_PHI_LENGTH, CUT_PHI_START } from '../geometry/cellShape'
import { detailPalette, palette } from '../palette'
import { Selectable } from '../Selectable'
import { NuclearPores } from './NuclearPores'
import { OrganelleMaterial } from './OrganelleMaterial'

const HETEROCHROMATIN_INNER = 0.8

/** Flat face closing one side of the cutaway: nucleoplasm with a rim of heterochromatin. */
function CutFace({ thetaStart, rotationY }: { thetaStart: number; rotationY: number }) {
  const { radius } = NUCLEUS
  return (
    <group rotation-y={rotationY}>
      <mesh>
        <circleGeometry args={[radius, 48, thetaStart, Math.PI]} />
        <OrganelleMaterial color={detailPalette.nucleoplasm} roughness={0.8} side={DoubleSide} />
      </mesh>
      <mesh position-z={0.01}>
        <ringGeometry args={[radius * HETEROCHROMATIN_INNER, radius, 48, 1, thetaStart, Math.PI]} />
        <OrganelleMaterial color={detailPalette.heterochromatin} roughness={0.8} side={DoubleSide} />
      </mesh>
    </group>
  )
}

export function Nucleus() {
  const { center, radius } = NUCLEUS

  return (
    <Selectable id="nucleus" center={center.toArray()} radius={radius * 1.1}>
      <group position={center}>
        <mesh>
          <sphereGeometry args={[radius, 64, 48, CUT_PHI_START, CUT_PHI_LENGTH]} />
          <OrganelleMaterial color={palette.nucleus} side={DoubleSide} />
        </mesh>
        {/* The window removes the +x/+z quadrant, leaving one face in the z=0 plane and one in x=0. */}
        <CutFace thetaStart={-Math.PI / 2} rotationY={0} />
        <CutFace thetaStart={Math.PI / 2} rotationY={Math.PI / 2} />
        <NuclearPores />
      </group>
    </Selectable>
  )
}

import { useMemo } from 'react'
import { DoubleSide } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { NUCLEOLUS } from '../cellLayout'
import { CUT_PHI_LENGTH, CUT_PHI_START } from '../geometry/cellShape'
import { createNucleolusTexture, DENSE_RIM, FIBRILLAR_CENTRES } from '../geometry/nucleolusTexture'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { ReactionNodes } from '../reactions/ReactionNodes'
import { onCutFaces } from './cutFaces'
import { markerRadius, placeReactions, type Slots } from './placeReactions'
import { SlotMarkers } from './SlotMarkers'

const onFace = (u: number, v: number) => onCutFaces(NUCLEOLUS.center, NUCLEOLUS.radius, u, v, 0.03)

const slots: Slots = {
  'fibrillar-centre': [0, 3, 1, 4].map((i) => onFace(FIBRILLAR_CENTRES[i][0], FIBRILLAR_CENTRES[i][1])),
  // On the dark rim around a fibrillar centre.
  'dense-fibrillar-component': [1, 4, 0, 3].map((i) => {
    const [u, v, radius] = FIBRILLAR_CENTRES[i]
    return onFace(u, v + radius + DENSE_RIM / 2)
  }),
  'granular-component': [
    [0.74, 0.02],
    [-0.74, 0],
    [0.22, 0.74],
    [-0.2, -0.72],
  ].map(([u, v]) => onFace(u, v)),
}

/**
 * The nucleolus cut open with the same window as the nucleus around it, showing its three
 * zones in cross-section on the two cut faces.
 */
export function NucleolusInterior({ focus }: { focus: FocusTarget }) {
  const texture = useMemo(() => createNucleolusTexture(), [])
  const placed = useMemo(() => placeReactions('nucleolus', slots), [])
  const radius = markerRadius(focus.radius)
  // One half-disc per cut face; see the matching faces of the nucleus.
  const faces = [
    { thetaStart: -Math.PI / 2, rotationY: 0 },
    { thetaStart: Math.PI / 2, rotationY: Math.PI / 2 },
  ]

  return (
    <>
      <group position={NUCLEOLUS.center}>
        <mesh castShadow>
          <sphereGeometry args={[NUCLEOLUS.radius, 48, 32, CUT_PHI_START, CUT_PHI_LENGTH]} />
          <OrganelleMaterial color={palette.nucleolus} roughness={0.9} side={DoubleSide} />
        </mesh>
        {faces.map(({ thetaStart, rotationY }) => (
          <mesh key={rotationY} rotation-y={rotationY}>
            <circleGeometry args={[NUCLEOLUS.radius, 64, thetaStart, Math.PI]} />
            <meshStandardMaterial map={texture} roughness={0.9} side={DoubleSide} />
          </mesh>
        ))}
      </group>
      <ReactionNodes placed={placed} radius={radius} />
      <SlotMarkers slots={slots} radius={radius} />
    </>
  )
}

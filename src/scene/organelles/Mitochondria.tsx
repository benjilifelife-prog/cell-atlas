import { useMemo } from 'react'
import { useAtlasStore } from '../../state/useAtlasStore'
import { mitochondria, openMitochondria } from '../cellLayout'
import { createMitochondrionGeometry, mitochondrionInterior } from '../geometry/mitochondrion'
import { MitochondrionModel } from '../interiors/MitochondrionModel'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { InstancedOrganelles } from './InstancedOrganelles'

/** One of the few mitochondria shown cut open in the overview. */
function OpenMitochondrion({ index }: { index: number }) {
  const body = mitochondria[index]
  // While it is focused, the interior view is drawn in its place.
  const focused = useAtlasStore(
    (state) => state.focus?.organelleId === 'mitochondrion' && state.focus.instance === index,
  )
  if (focused) return null

  return (
    <Selectable id="mitochondrion" instance={index} center={body.position.toArray()} radius={body.radius}>
      <group position={body.position} quaternion={body.quaternion} scale={body.scale}>
        <MitochondrionModel parts={mitochondrionInterior()} />
      </group>
    </Selectable>
  )
}

export function Mitochondria() {
  const geometry = useMemo(createMitochondrionGeometry, [])

  return (
    <>
      <InstancedOrganelles
        id="mitochondrion"
        bodies={mitochondria}
        geometry={geometry}
        color={palette.mitochondrion}
        detached={openMitochondria}
        drift={0.04}
      />
      {openMitochondria.map((index) => (
        <OpenMitochondrion key={index} index={index} />
      ))}
    </>
  )
}

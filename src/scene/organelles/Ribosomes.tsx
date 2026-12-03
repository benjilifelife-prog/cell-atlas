import { freeRibosomes, labelAnchors } from '../cellLayout'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { InstancedSpheres } from './InstancedSpheres'

/** Free cytosolic ribosomes. The ER-bound ones are drawn as part of the rough ER. */
export function Ribosomes() {
  const { center, radius } = labelAnchors.ribosome.focus

  return (
    <Selectable id="ribosome" center={center} radius={radius} focusAtHit>
      <InstancedSpheres points={freeRibosomes.points} radius={0.055} color={palette.ribosome} />
    </Selectable>
  )
}

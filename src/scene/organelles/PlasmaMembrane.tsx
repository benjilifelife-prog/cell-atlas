import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DoubleSide, type Group, MathUtils } from 'three'
import { useCellEffect } from '../../state/useStudyStore'
import { labelAnchors } from '../cellLayout'
import { createCellShell } from '../geometry/cellShape'
import { buildMicrovilli } from '../geometry/microvilli'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { Instances } from './Instances'
import { OrganelleMaterial } from './OrganelleMaterial'

export function PlasmaMembrane() {
  const shell = useMemo(() => createCellShell(), [])
  const microvilli = useMemo(() => buildMicrovilli(), [])
  const { center, radius } = labelAnchors['plasma-membrane'].focus
  // When the sodium pump fails, water follows sodium in and the cell swells.
  const swelling = useCellEffect('swelling')
  const body = useRef<Group>(null)
  useFrame(({ clock }, delta) => {
    if (!body.current) return
    const target = swelling ? 1.05 + 0.012 * Math.sin(clock.elapsedTime * 2.2) : 1
    body.current.scale.setScalar(MathUtils.damp(body.current.scale.x, target, 2, delta))
  })

  return (
    <Selectable id="plasma-membrane" center={center} radius={radius} envelope focusAtHit>
      <group ref={body}>
        {/* Drawn after everything inside it so the film blends over the contents. */}
        <mesh geometry={shell} renderOrder={10} userData={{ part: 'shell' }}>
          <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.4} roughness={0.25} side={DoubleSide} film />
        </mesh>
        <Instances matrices={microvilli} hideWhenFaded part="microvilli">
          <capsuleGeometry args={[0.035, 1, 2, 5]} />
          <OrganelleMaterial color={palette['plasma-membrane']} roughness={0.4} drift={0.03} />
        </Instances>
      </group>
    </Selectable>
  )
}

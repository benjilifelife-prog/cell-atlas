import { useLayoutEffect, useRef } from 'react'
import { type BufferGeometry, Color, type InstancedMesh, Matrix4, Vector3 } from 'three'
import { useAtlasStore } from '../../state/useAtlasStore'
import type { Body } from '../cellLayout'
import { interiors } from '../interiors/registry'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

interface InstancedOrganellesProps {
  id: string
  bodies: Body[]
  geometry: BufferGeometry
  color: string
  /** Indices of bodies the caller draws itself; they are left out of the shared mesh. */
  detached?: number[]
  /** How far each copy drifts about its place, in the geometry's own units. */
  drift?: number
}

const HIDDEN = new Vector3(0, 0, 0)
// Instance colours multiply the base colour; above 1 brightens the hovered copy.
const HOVER_TINT = new Color(1.7, 1.7, 1.7)
const NO_TINT = new Color(1, 1, 1)

/**
 * An organelle that occurs many times in the cell, drawn in one draw call. Each copy can
 * be hovered and clicked on its own. The focused copy is lifted out of the shared mesh:
 * its interior view takes its place, or a solid copy if the organelle has no interior.
 */
export function InstancedOrganelles({ id, bodies, geometry, color, detached, drift }: InstancedOrganellesProps) {
  const mesh = useRef<InstancedMesh>(null)
  const focusedInstance = useAtlasStore((state) => (state.focus?.organelleId === id ? state.focus.instance : null))
  const hoveredInstance = useAtlasStore((state) => (state.hovered?.organelleId === id ? state.hovered.instance : null))
  const focused = focusedInstance === null ? undefined : bodies[focusedInstance]

  useLayoutEffect(() => {
    if (!mesh.current) return
    const matrix = new Matrix4()
    bodies.forEach((body, i) => {
      const drawnElsewhere = i === focusedInstance || detached?.includes(i)
      matrix.compose(body.position, body.quaternion, drawnElsewhere ? HIDDEN : body.scale)
      mesh.current!.setMatrixAt(i, matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [bodies, focusedInstance, detached])

  useLayoutEffect(() => {
    if (!mesh.current) return
    bodies.forEach((_, i) => mesh.current!.setColorAt(i, i === hoveredInstance ? HOVER_TINT : NO_TINT))
    mesh.current.instanceColor!.needsUpdate = true
  }, [bodies, hoveredInstance])

  return (
    <>
      <Selectable id={id} instances={bodies}>
        <instancedMesh ref={mesh} args={[undefined, undefined, bodies.length]} geometry={geometry} castShadow receiveShadow>
          <OrganelleMaterial color={color} drift={drift} />
        </instancedMesh>
      </Selectable>
      {focused && !interiors[id] && (
        <mesh geometry={geometry} position={focused.position} quaternion={focused.quaternion} scale={focused.scale} receiveShadow>
          <OrganelleMaterial color={color} />
        </mesh>
      )}
    </>
  )
}

import { type ThreeEvent, useFrame } from '@react-three/fiber'
import { type ReactNode, useRef } from 'react'
import { type Group, type Material, MathUtils, Mesh, MeshStandardMaterial } from 'three'
import { useAtlasStore, type Vec3 } from '../state/useAtlasStore'

const FADED_OPACITY = 0.05
const FADE_SPEED = 5
const HOVER_EMISSIVE = 0.45
// A press that moved further than this (px) was an orbit drag, not a click.
const CLICK_DRAG_TOLERANCE = 4

interface SelectableProps {
  id: string
  instance?: number
  center: Vec3
  radius: number
  /**
   * Shell-like structures (plasma membrane, cytosol) surround everything else, so they
   * give way to any discrete organelle under the pointer.
   */
  envelope?: boolean
  /** Focus on the point that was clicked instead of `center`. */
  focusAtHit?: boolean
  /** Ids of organelles whose focused view should keep this one visible too. */
  visibleWith?: string[]
  children: ReactNode
}

interface SelectableData {
  selectable?: boolean
  envelope?: boolean
}

interface BaseAppearance {
  opacity: number
  transparent: boolean
  depthWrite: boolean
  emissiveIntensity: number
}

function applyAppearance(material: Material, fade: number, highlighted: boolean) {
  const base: BaseAppearance = (material.userData.base ??= {
    opacity: material.opacity,
    transparent: material.transparent,
    depthWrite: material.depthWrite,
    emissiveIntensity: material instanceof MeshStandardMaterial ? material.emissiveIntensity : 0,
  })
  material.opacity = base.opacity * fade
  material.depthWrite = base.depthWrite && fade > 0.5
  const transparent = base.transparent || fade < 1
  if (material.transparent !== transparent) {
    material.transparent = transparent
    // Opaque materials compile with alpha forced to 1, so the shader has to be swapped.
    material.needsUpdate = true
  }
  if (material instanceof MeshStandardMaterial) {
    material.emissiveIntensity = highlighted ? HOVER_EMISSIVE : base.emissiveIntensity
  }
}

/**
 * Makes its children one clickable organelle: hover highlights it, click flies the
 * camera to it, and it fades out while a different organelle is focused.
 */
export function Selectable({
  id,
  instance = 0,
  center,
  radius,
  envelope = false,
  focusAtHit = false,
  visibleWith,
  children,
}: SelectableProps) {
  const group = useRef<Group>(null)
  const applied = useRef({ fade: 1, highlighted: false })

  useFrame((_, delta) => {
    if (!group.current) return
    const { focus, hovered } = useAtlasStore.getState()
    const shown =
      !focus ||
      (focus.organelleId === id && focus.instance === instance) ||
      (visibleWith?.includes(focus.organelleId) ?? false)
    const target = shown ? 1 : FADED_OPACITY
    const highlighted = hovered?.organelleId === id && hovered.instance === instance
    const previous = applied.current
    if (previous.fade === target && previous.highlighted === highlighted) return

    let fade = MathUtils.damp(previous.fade, target, FADE_SPEED, delta)
    if (Math.abs(fade - target) < 0.002) fade = target
    applied.current = { fade, highlighted }
    group.current.traverse((object) => {
      if (!(object instanceof Mesh)) return
      const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) applyAppearance(material, fade, highlighted)
    })
  })

  const yieldsToOrganelle = (event: ThreeEvent<MouseEvent>) =>
    envelope &&
    event.intersections.some((hit) => {
      const data = hit.eventObject.userData as SelectableData
      return data.selectable && !data.envelope
    })

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    const { focus, setHovered } = useAtlasStore.getState()
    if (focus || yieldsToOrganelle(event)) return
    event.stopPropagation()
    setHovered({ organelleId: id, instance })
  }

  const handlePointerOut = () => {
    const { hovered, setHovered } = useAtlasStore.getState()
    if (hovered?.organelleId === id && hovered.instance === instance) setHovered(null)
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > CLICK_DRAG_TOLERANCE) return
    const { focus, focusOn } = useAtlasStore.getState()
    if (focus || yieldsToOrganelle(event)) return
    event.stopPropagation()
    focusOn({ organelleId: id, instance, center: focusAtHit ? event.point.toArray() : center, radius })
  }

  const userData: SelectableData = { selectable: true, envelope }

  return (
    <group
      ref={group}
      userData={userData}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}
    </group>
  )
}

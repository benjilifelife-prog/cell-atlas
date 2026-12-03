import { type ThreeEvent, useFrame } from '@react-three/fiber'
import { type ReactNode, useRef } from 'react'
import { type Group, type Material, MathUtils, Mesh, MeshStandardMaterial } from 'three'
import { type FocusTarget, useAtlasStore, type Vec3 } from '../state/useAtlasStore'
import type { Body } from './cellLayout'
import { interiors } from './interiors/registry'

// Blending happens in linear light, where 0.008 reads as a faint ghost (about 8% on screen).
const FADED_OPACITY = 0.008
const FADE_SPEED = 5
const HOVER_EMISSIVE = 0.45
// A press that moved further than this (px) was an orbit drag, not a click.
const CLICK_DRAG_TOLERANCE = 4

interface SingleProps {
  instance?: number
  center: Vec3
  radius: number
  /** Focus on the point that was clicked instead of `center`. */
  focusAtHit?: boolean
  instances?: undefined
}

interface InstancedProps {
  /**
   * The children are one InstancedMesh with a copy per body. Pointer events then target
   * the copy under the pointer, and the caller draws the hover and focus states itself.
   */
  instances: Body[]
}

type SelectableProps = (SingleProps | InstancedProps) & {
  id: string
  /**
   * Shell-like structures (plasma membrane, cytosol) surround everything else, so they
   * give way to any discrete organelle under the pointer.
   */
  envelope?: boolean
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
export function Selectable(props: SelectableProps) {
  const { id, envelope = false, visibleWith, children } = props
  const group = useRef<Group>(null)
  const applied = useRef({ fade: 1, highlighted: false })

  // Which copy an event is about. For a single organelle that is always the same one.
  const targetOf = (event: ThreeEvent<MouseEvent>): FocusTarget | null => {
    if (props.instances) {
      const body = event.instanceId === undefined ? undefined : props.instances[event.instanceId]
      return body ? { organelleId: id, instance: event.instanceId!, center: body.position.toArray(), radius: body.radius } : null
    }
    const center = props.focusAtHit ? event.point.toArray() : props.center
    return { organelleId: id, instance: props.instance ?? 0, center, radius: props.radius }
  }

  const isThisOne = (target: { organelleId: string; instance: number } | null) =>
    target?.organelleId === id && !props.instances && target.instance === (props.instance ?? 0)

  useFrame((_, delta) => {
    if (!group.current) return
    const { focus, hovered } = useAtlasStore.getState()
    // While focused, an organelle stays solid unless its interior view is drawn in its place.
    const keptWhenFocused = isThisOne(focus) && !interiors[id]?.replacesOverview
    const shown = !focus || keptWhenFocused || (visibleWith?.includes(focus.organelleId) ?? false)
    const target = shown ? 1 : FADED_OPACITY
    const highlighted = isThisOne(hovered)
    const previous = applied.current
    if (previous.fade === target && previous.highlighted === highlighted) return

    let fade = MathUtils.damp(previous.fade, target, FADE_SPEED, delta)
    if (Math.abs(fade - target) < 0.002) fade = target
    applied.current = { fade, highlighted }
    group.current.traverse((object) => {
      if (!(object instanceof Mesh)) return
      // A ghosted organelle should not keep throwing a solid shadow.
      const castsShadow: boolean = (object.userData.castsShadow ??= object.castShadow)
      object.castShadow = castsShadow && fade > 0.5
      if (object.userData.hideWhenFaded) object.visible = fade > 0.3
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
    const target = targetOf(event)
    if (!target) return
    event.stopPropagation()
    setHovered({ organelleId: id, instance: target.instance })
  }

  const handlePointerOut = () => {
    const { hovered, setHovered } = useAtlasStore.getState()
    if (hovered?.organelleId === id && (props.instances || isThisOne(hovered))) setHovered(null)
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > CLICK_DRAG_TOLERANCE) return
    const { focus, focusOn } = useAtlasStore.getState()
    if (focus || yieldsToOrganelle(event)) return
    const target = targetOf(event)
    if (!target) return
    event.stopPropagation()
    focusOn(target)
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

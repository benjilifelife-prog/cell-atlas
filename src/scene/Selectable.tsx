import { type ThreeEvent, useFrame } from '@react-three/fiber'
import { type ReactNode, useRef } from 'react'
import { AdditiveBlending, type Blending, Color, type Group, type Material, MathUtils, Mesh, MeshStandardMaterial, type Texture } from 'three'
import { type FocusTarget, useAtlasStore, type Vec3 } from '../state/useAtlasStore'
import { activePerturbation, affectedOrganelles } from '../state/useStudyStore'
import { activeStains, isSightseeing } from '../state/useViewStore'
import type { Body } from './cellLayout'
import { interiors } from './interiors/registry'
import { pickOrganelle } from './navigation'

// Blending happens in linear light, where 0.008 reads as a faint ghost (about 8% on screen).
const FADED_OPACITY = 0.008
// While a toxin or disease is applied, the organelles it does not touch are set back this far.
const BYSTANDER_OPACITY = 0.16
const FADE_SPEED = 5
const HOVER_EMISSIVE = 0.45
// An organelle caught up in the active toxin or disease glows this colour, pulsing.
const STRESS_COLOR = new Color('#ff2b4a')
const STRESS_PULSES_PER_SECOND = 0.6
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
  emissive?: Color
  color?: Color
  emissiveMap?: Texture | null
  blending: Blending
  fog: boolean
}

/**
 * Microscope mode. A stained structure is drawn as light added to a dark field, in the
 * colour of its stain, so that overlapping structures add up as they do in a fluorescence
 * image. Anything unstained is not drawn. `stain` is undefined when the mode is off.
 */
function applyStain(material: Material, base: BaseAppearance, stain: Color | null | undefined) {
  const stained = stain !== undefined
  material.visible = stain !== null
  if (material.userData.stained !== stained) {
    material.userData.stained = stained
    material.blending = stained ? AdditiveBlending : base.blending
    if (material instanceof MeshStandardMaterial) {
      // Fog would add a haze of the backdrop's colour over a dark field.
      material.fog = stained ? false : base.fog
      // A textured surface keeps its pattern: the texture now shapes the glow instead of the lit colour.
      material.emissiveMap = stained ? material.map : (base.emissiveMap ?? null)
      if (!stained && base.color) material.color.copy(base.color)
    }
    material.needsUpdate = true
  }
  if (!stain) return
  material.opacity = 0.6
  material.depthWrite = false
  if (!material.transparent) {
    material.transparent = true
    material.needsUpdate = true
  }
  if (material instanceof MeshStandardMaterial) {
    material.color.copy(stain).multiplyScalar(0.3)
    material.emissive.copy(stain)
    material.emissiveIntensity = 1
  }
}

/** `stress` runs from 0 (none) to 1 (the peak of a pulse). */
function applyAppearance(material: Material, fade: number, highlighted: boolean, stress: number, stain: Color | null | undefined) {
  const standard = material instanceof MeshStandardMaterial ? material : undefined
  const base: BaseAppearance = (material.userData.base ??= {
    opacity: material.opacity,
    transparent: material.transparent,
    depthWrite: material.depthWrite,
    emissiveIntensity: standard?.emissiveIntensity ?? 0,
    emissive: standard?.emissive.clone(),
    color: standard?.color.clone(),
    emissiveMap: standard?.emissiveMap,
    blending: material.blending,
    fog: standard?.fog ?? true,
  })
  if (stain !== undefined || material.userData.stained) applyStain(material, base, stain)
  if (stain !== undefined) return
  material.opacity = base.opacity * fade
  material.depthWrite = base.depthWrite && fade > 0.5
  const transparent = base.transparent || fade < 1
  if (material.transparent !== transparent) {
    material.transparent = transparent
    // Opaque materials compile with alpha forced to 1, so the shader has to be swapped.
    material.needsUpdate = true
  }
  if (material instanceof MeshStandardMaterial) {
    // A see-through shell would hide what is inside it if it glowed as strongly as a solid body.
    material.emissiveIntensity = Math.max(highlighted ? HOVER_EMISSIVE : base.emissiveIntensity, stress * (base.transparent ? 0.3 : 0.9))
    if (base.emissive) material.emissive.copy(base.emissive).lerp(STRESS_COLOR, Math.min(1, stress * 3))
  }
}

/**
 * Makes its children one clickable organelle: hover highlights it, click flies the
 * camera to it, and it fades out while a different organelle is focused.
 */
export function Selectable(props: SelectableProps) {
  const { id, envelope = false, visibleWith, children } = props
  const group = useRef<Group>(null)
  const applied = useRef<{ fade: number; highlighted: boolean; stressed: boolean; stains?: Map<string, Color> }>({
    fade: 1,
    highlighted: false,
    stressed: false,
  })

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

  useFrame(({ clock }, delta) => {
    if (!group.current) return
    const { focus, hovered } = useAtlasStore.getState()
    const perturbation = activePerturbation()
    const stressed = perturbation !== undefined && affectedOrganelles(perturbation).has(id)
    // While focused, an organelle stays solid unless its interior view is drawn in its place.
    const keptWhenFocused = isThisOne(focus) && !interiors[id]?.replacesOverview
    const shown = !focus || keptWhenFocused || (visibleWith?.includes(focus.organelleId) ?? false)
    const target = !shown ? FADED_OPACITY : perturbation && !stressed && !focus ? BYSTANDER_OPACITY : 1
    const highlighted = isThisOne(hovered)
    const previous = applied.current
    // Nothing to do unless something is changing; a stressed organelle pulses every frame.
    const stains = activeStains()
    if (previous.fade === target && previous.highlighted === highlighted && !stressed && !previous.stressed && previous.stains === stains) return
    const stress = stressed ? 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * Math.PI * 2 * STRESS_PULSES_PER_SECOND)) : 0

    let fade = MathUtils.damp(previous.fade, target, FADE_SPEED, delta)
    if (Math.abs(fade - target) < 0.002) fade = target
    applied.current = { fade, highlighted, stressed, stains }
    group.current.traverse((object) => {
      if (!(object instanceof Mesh)) return
      // A ghosted organelle should not keep throwing a solid shadow.
      const castsShadow: boolean = (object.userData.castsShadow ??= object.castShadow)
      object.castShadow = castsShadow && fade > 0.5 && !stains
      if (object.userData.hideWhenFaded) object.visible = fade > 0.3
      // A stain lights up a whole organelle, or the one named part of it that the mesh belongs to.
      const part: string | undefined = object.userData.part
      const stain = stains && ((part ? stains.get(`${id}:${part}`) : undefined) ?? stains.get(id) ?? null)
      const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) applyAppearance(material, fade, highlighted, stress, stain)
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
    if (focus || isSightseeing() || yieldsToOrganelle(event)) return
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
    const { focus } = useAtlasStore.getState()
    if (focus || yieldsToOrganelle(event)) return
    const target = targetOf(event)
    if (!target) return
    event.stopPropagation()
    pickOrganelle(target)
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

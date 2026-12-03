import { QuadraticBezierLine } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { type ComponentRef, useMemo, useRef } from 'react'
import { type Mesh, Vector3 } from 'three'
import { type CompartmentLink, compartmentLinks, type LinkEnd } from '../../data/links'
import { atlas } from '../../data/loader'
import { useActivePathwayId } from '../../state/useActivePathway'
import { type FocusTarget, useAtlasStore } from '../../state/useAtlasStore'
import { labelAnchors } from '../cellLayout'
import { pathwayColor } from '../palette'
import { anchorPosition, reactionAnchorKey } from '../screenAnchors'

const Y_AXIS = new Vector3(0, 1, 0)
const FLOW_SPEED = 1.2
// Where along the arc the arrowhead sits (0 = start, 1 = end).
const ARROW_AT = 0.86
// The arc and its arrowhead are an annotation: drawn over everything, in front of the scene.
const OVERLAY = { depthTest: false, transparent: true, renderOrder: 20 }

type Arc = ComponentRef<typeof QuadraticBezierLine>

/**
 * Where one end of a link is in the scene. In the focused organelle that is the
 * reaction's own marker; anywhere else it is the organelle as placed in the overview.
 */
function locate(end: LinkEnd, focus: FocusTarget | null, target: Vector3): Vector3 {
  if (focus && end.organelleId === focus.organelleId) {
    const marker = end.reactionId ? anchorPosition(reactionAnchorKey(end.reactionId)) : undefined
    // A marker that has not been drawn yet still sits at the origin.
    return marker && marker.lengthSq() > 0 ? target.copy(marker) : target.set(...focus.center)
  }
  return target.set(...labelAnchors[end.organelleId].focus.center)
}

/**
 * An arc from one compartment to another: a dark halo for contrast, dashes that run in
 * the direction of flow, an arrowhead near the far end and a dot at each end.
 */
function LinkArc({ link, focus }: { link: CompartmentLink; focus: FocusTarget | null }) {
  const halo = useRef<Arc>(null)
  const dashes = useRef<Arc>(null)
  const arrow = useRef<Mesh>(null)
  const startDot = useRef<Mesh>(null)
  const endDot = useRef<Mesh>(null)
  const v = useMemo(
    () => ({ start: new Vector3(), end: new Vector3(), bend: new Vector3(), along: new Vector3(), out: new Vector3(), side: new Vector3() }),
    [],
  )
  const color = pathwayColor(link.pathwayId)
  // Everything is sized to what is on screen: the focused organelle, or the whole cell.
  const size = focus ? focus.radius : 5

  useFrame((_, delta) => {
    if (!halo.current || !dashes.current || !arrow.current || !startDot.current || !endDot.current) return
    const { start, end, bend, along, out, side } = v
    locate(link.from, focus, start)
    locate(link.to, focus, end)

    // Bow the arc away from the middle of the cell so it clears what lies between, and to
    // one side of the direct line. The side flips with direction, so a link there and a
    // link back between the same two places curve apart instead of lying on top of each other.
    bend.addVectors(start, end).multiplyScalar(0.5)
    along.subVectors(end, start)
    const span = along.length()
    out.copy(bend.lengthSq() > 1e-4 ? bend : Y_AXIS).normalize()
    side.crossVectors(along, out).normalize()
    bend.addScaledVector(out, span * 0.26).addScaledVector(side, span * 0.2)

    for (const arc of [halo.current, dashes.current]) arc.setPoints(start, end, bend)
    // The dash pattern is measured along the line, so it has to be re-measured as the line moves.
    dashes.current.computeLineDistances()
    dashes.current.material.dashOffset -= delta * FLOW_SPEED * size * 0.1
    startDot.current.position.copy(start)
    endDot.current.position.copy(end)

    // Point on the curve and its direction there, for the arrowhead.
    const t = ARROW_AT
    arrow.current.position
      .copy(start)
      .multiplyScalar((1 - t) ** 2)
      .addScaledVector(bend, 2 * (1 - t) * t)
      .addScaledVector(end, t * t)
    along
      .subVectors(bend, start)
      .multiplyScalar(2 * (1 - t))
      .addScaledVector(out.subVectors(end, bend), 2 * t)
      .normalize()
    arrow.current.quaternion.setFromUnitVectors(Y_AXIS, along)
  })

  // Lines move every frame without their bounds being recomputed, so they must not be culled by them.
  return (
    <>
      <QuadraticBezierLine ref={halo} start={[0, 0, 0]} end={[0, 0, 0]} color="#04061a" lineWidth={8} opacity={0.6} frustumCulled={false} {...OVERLAY} renderOrder={19} />
      <QuadraticBezierLine
        ref={dashes}
        start={[0, 0, 0]}
        end={[0, 0, 0]}
        color={color}
        lineWidth={3.5}
        dashed
        dashSize={size * 0.07}
        gapSize={size * 0.04}
        frustumCulled={false}
        {...OVERLAY}
      />
      <mesh ref={arrow} renderOrder={OVERLAY.renderOrder}>
        <coneGeometry args={[size * 0.05, size * 0.14, 14]} />
        <meshBasicMaterial color={color} depthTest={false} transparent />
      </mesh>
      {[startDot, endDot].map((dot, i) => (
        <mesh key={i} ref={dot} renderOrder={OVERLAY.renderOrder}>
          <sphereGeometry args={[size * 0.035, 14, 10]} />
          <meshBasicMaterial color={color} depthTest={false} transparent />
        </mesh>
      ))}
    </>
  )
}

/**
 * The route of the active pathway between organelles: one arc for each place it crosses
 * from one compartment to another.
 */
export function CompartmentLinks() {
  const pathwayId = useActivePathwayId()
  const focus = useAtlasStore((state) => state.focus)
  const links = useMemo(() => (pathwayId ? compartmentLinks(atlas, pathwayId) : []), [pathwayId])

  return (
    <>
      {links.map((link) => (
        <LinkArc key={`${link.from.reactionId ?? link.from.organelleId}>${link.to.reactionId ?? link.to.organelleId}`} link={link} focus={focus} />
      ))}
    </>
  )
}

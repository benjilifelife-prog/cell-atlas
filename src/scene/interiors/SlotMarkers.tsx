import type { Vector3 } from 'three'
import type { Slots } from './placeReactions'

// Open the app with ?slots in the address to see every position a reaction marker can
// take in the focused interior. Useful when designing an interior or adding reactions.
export const showSlots = new URLSearchParams(window.location.search).has('slots')

const COLORS = ['#ffffff', '#ff7ad9', '#7affc1', '#ffd84d', '#7ac8ff']

interface SlotMarkersProps {
  slots: Slots
  radius: number
  toScene?: (slot: Vector3) => Vector3
}

/** Debug view of an interior's slots, one colour per sub-compartment. */
export function SlotMarkers({ slots, radius, toScene = (slot) => slot }: SlotMarkersProps) {
  if (!showSlots) return null
  return (
    <>
      {Object.values(slots).flatMap((positions, group) =>
        positions.map((slot, i) => (
          <mesh key={`${group}-${i}`} position={toScene(slot.clone())}>
            <sphereGeometry args={[radius * 0.7, 10, 8]} />
            <meshBasicMaterial color={COLORS[group % COLORS.length]} />
          </mesh>
        )),
      )}
    </>
  )
}

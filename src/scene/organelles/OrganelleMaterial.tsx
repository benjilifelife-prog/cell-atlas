import type { Side } from 'three'

interface OrganelleMaterialProps {
  color: string
  opacity?: number
  roughness?: number
  side?: Side
}

/**
 * Shared look for organelle surfaces. The faint emissive tint keeps colours readable in
 * shadow and is what Selectable brightens on hover.
 */
export function OrganelleMaterial({ color, opacity = 1, roughness = 0.55, side }: OrganelleMaterialProps) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={0.06}
      roughness={roughness}
      metalness={0.05}
      opacity={opacity}
      transparent={opacity < 1}
      depthWrite={opacity >= 1}
      side={side}
    />
  )
}

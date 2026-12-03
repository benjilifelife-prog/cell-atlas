import type { Side, WebGLProgramParametersWithUniforms } from 'three'

interface OrganelleMaterialProps {
  color: string
  opacity?: number
  roughness?: number
  side?: Side
  /** Fade the surface out where it faces the viewer, like a thin glassy film. */
  film?: boolean
}

const FACING = 'clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0)'

// Rim light: surfaces glow slightly where they turn away from the viewer, which
// separates overlapping organelles and gives them a soft, wet look.
const RIM_LIGHT = `#include <emissivemap_fragment>
  totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0), 0.35) * pow(1.0 - ${FACING}, 3.0) * 0.55;`

const FILM_ALPHA = `diffuseColor.a *= mix(0.08, 1.0, pow(1.0 - ${FACING}, 2.0));
  #include <opaque_fragment>`

function addRimLight(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', RIM_LIGHT)
}

function addRimLightAndFilm(shader: WebGLProgramParametersWithUniforms) {
  addRimLight(shader)
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', FILM_ALPHA)
}

/**
 * Shared look for organelle surfaces. The faint emissive tint keeps colours readable in
 * shadow and is what Selectable brightens on hover.
 */
export function OrganelleMaterial({ color, opacity = 1, roughness = 0.5, side, film = false }: OrganelleMaterialProps) {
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
      onBeforeCompile={film ? addRimLightAndFilm : addRimLight}
    />
  )
}

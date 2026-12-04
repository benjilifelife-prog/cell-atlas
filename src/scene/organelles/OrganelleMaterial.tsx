import { useMemo } from 'react'
import type { Plane, Side, WebGLProgramParametersWithUniforms } from 'three'
import { motionTime } from '../motion'

interface OrganelleMaterialProps {
  color: string
  opacity?: number
  roughness?: number
  side?: Side
  /** Fade the surface out where it faces the viewer, like a thin glassy film. */
  film?: boolean
  /**
   * For instanced meshes: how far each copy drifts about its place, in the mesh's own
   * units. Every copy moves on its own slow path, like a particle jostled in the cytosol.
   */
  drift?: number
  /** Take each vertex's colour from the geometry and multiply it into `color`. */
  vertexColors?: boolean
  /** Draw only what lies on the positive side of every plane. Needs local clipping enabled on the renderer. */
  clippingPlanes?: Plane[]
}

const FACING = 'clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0)'

// Rim light: surfaces glow slightly where they turn away from the viewer, which
// separates overlapping organelles and gives them a soft, wet look.
const RIM_LIGHT = `#include <emissivemap_fragment>
  totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0), 0.35) * pow(1.0 - ${FACING}, 3.0) * 0.7;`

const FILM_ALPHA = `diffuseColor.a *= mix(0.08, 1.0, pow(1.0 - ${FACING}, 2.0));
  #include <opaque_fragment>`

// Drift is computed on the graphics card, so thousands of particles cost nothing extra.
// Each copy's phase comes from where it sits, which makes neighbours move independently.
const DRIFT = `#include <begin_vertex>
  #ifdef USE_INSTANCING
    float driftPhase = dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719));
    transformed += uDrift * vec3(
      sin(uTime * 0.9 + driftPhase),
      sin(uTime * 1.13 + driftPhase * 1.3),
      sin(uTime * 0.71 + driftPhase * 1.7)
    );
  #endif`

/**
 * Shared look for organelle surfaces. The faint emissive tint keeps colours readable in
 * shadow and is what Selectable brightens on hover.
 */
export function OrganelleMaterial({
  color,
  opacity = 1,
  roughness = 0.5,
  side,
  film = false,
  drift = 0,
  vertexColors = false,
  clippingPlanes,
}: OrganelleMaterialProps) {
  const drifts = drift > 0

  const customise = useMemo(
    () => (shader: WebGLProgramParametersWithUniforms) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', RIM_LIGHT)
      if (film) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', FILM_ALPHA)
      if (drift > 0) {
        shader.uniforms.uTime = motionTime
        shader.uniforms.uDrift = { value: drift }
        shader.vertexShader = `uniform float uTime;\nuniform float uDrift;\n${shader.vertexShader}`.replace(
          '#include <begin_vertex>',
          DRIFT,
        )
      }
    },
    [film, drift],
  )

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
      vertexColors={vertexColors}
      clippingPlanes={clippingPlanes ?? null}
      onBeforeCompile={customise}
      // Compiled shaders are shared between materials with the same key, so the key must
      // name every variation made above.
      customProgramCacheKey={() => `organelle:${film}:${drifts}`}
    />
  )
}

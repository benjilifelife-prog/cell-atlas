import {
  Bloom,
  BrightnessContrast,
  EffectComposer,
  HueSaturation,
  N8AO,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

interface AmbientOcclusionPass {
  autoDetectTransparency: boolean
  configuration: { transparencyAware: boolean }
}

/**
 * Left to itself, the ambient occlusion pass draws every transparent object a second time
 * so that it can leave them unshaded. While an organelle is focused the whole rest of the
 * cell is transparent, which made that second pass cost more than the scene itself.
 */
function skipTransparencyPass(pass: AmbientOcclusionPass | null) {
  if (!pass) return
  pass.autoDetectTransparency = false
  pass.configuration.transparencyAware = false
}

/**
 * Screen-space finishing: ambient occlusion darkens the crevices between packed
 * organelles (the main depth cue in a crowded cell), bloom lets rim-lit edges and
 * reaction markers glow, a little added saturation and contrast makes the colours
 * vivid, and the vignette settles the cell into the backdrop. Ambient occlusion is the
 * costly one and can be left out. `glow` is for microscope mode, where everything drawn
 * is a light source and should bleed into its surroundings as fluorescence does.
 */
export function Effects({ ambientOcclusion, glow = false }: { ambientOcclusion: boolean; glow?: boolean }) {
  return (
    // Keyed so the chain of passes is rebuilt cleanly when ambient occlusion comes or goes.
    <EffectComposer key={String(ambientOcclusion)}>
      {ambientOcclusion ? (
        <N8AO ref={skipTransparencyPass} aoRadius={1.4} distanceFalloff={1} intensity={3} quality="medium" halfRes />
      ) : (
        <></>
      )}
      <Bloom mipmapBlur intensity={glow ? 1.5 : 0.55} luminanceThreshold={glow ? 0.25 : 0.72} luminanceSmoothing={0.25} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {/* Colour grading comes after tone mapping: applied to unbounded light values it clips shadows to black. */}
      <HueSaturation saturation={0.14} />
      <BrightnessContrast contrast={0.05} />
      <Vignette offset={0.3} darkness={glow ? 0.85 : 0.62} />
    </EffectComposer>
  )
}

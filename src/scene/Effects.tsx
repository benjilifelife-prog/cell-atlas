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

/**
 * Screen-space finishing: ambient occlusion darkens the crevices between packed
 * organelles (the main depth cue in a crowded cell), bloom lets rim-lit edges and
 * reaction markers glow, a little added saturation and contrast makes the colours
 * vivid, and the vignette settles the cell into the backdrop.
 */
export function Effects() {
  return (
    <EffectComposer>
      <N8AO aoRadius={1.4} distanceFalloff={1} intensity={3} quality="medium" halfRes />
      <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.25} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {/* Colour grading comes after tone mapping: applied to unbounded light values it clips shadows to black. */}
      <HueSaturation saturation={0.14} />
      <BrightnessContrast contrast={0.05} />
      <Vignette offset={0.3} darkness={0.62} />
    </EffectComposer>
  )
}

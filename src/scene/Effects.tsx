import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

/**
 * Screen-space finishing: ambient occlusion darkens the crevices between packed
 * organelles (the main depth cue in a crowded cell), bloom lets rim-lit edges glow,
 * and the vignette settles the cell into the background.
 */
export function Effects() {
  return (
    <EffectComposer>
      <N8AO aoRadius={1.4} distanceFalloff={1} intensity={3} quality="medium" halfRes />
      <Bloom mipmapBlur intensity={0.35} luminanceThreshold={0.8} luminanceSmoothing={0.25} />
      <Vignette offset={0.3} darkness={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

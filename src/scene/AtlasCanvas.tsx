import { Environment, Lightformer } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Backdrop } from './Backdrop'
import { useAtlasStore } from '../state/useAtlasStore'
import { CameraRig } from './CameraRig'
import { CellOverview } from './CellOverview'
import { HOME_CAMERA } from './cellLayout'
import { Effects } from './Effects'
import { LabelProjector } from './LabelProjector'
import { BACKGROUND } from './palette'

/**
 * A white key light, plus coloured light panels for reflections: cyan from one side and
 * pink from the other, so surfaces pick up two tones. Nothing has to be downloaded.
 */
function Lighting() {
  return (
    <>
      <directionalLight
        position={[14, 22, 16]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      >
        {/* Shadow frustum just large enough to hold the cell. */}
        <orthographicCamera attach="shadow-camera" args={[-14, 14, 14, -14, 5, 60]} />
      </directionalLight>
      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={['#0a1620']} />
        <Lightformer form="rect" intensity={3} color="#eaf6ff" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={18} />
        <Lightformer form="rect" intensity={2.4} color="#ff8fd6" position={[12, 2, -8]} rotation-y={-Math.PI / 2} scale={10} />
        <Lightformer form="rect" intensity={2.2} color="#5ee7ff" position={[-12, -2, 6]} rotation-y={Math.PI / 2} scale={12} />
        <Lightformer form="rect" intensity={1.2} color="#7a5cff" position={[0, -12, 0]} rotation-x={-Math.PI / 2} scale={16} />
      </Environment>
    </>
  )
}

export function AtlasCanvas() {
  const hovering = useAtlasStore((state) => state.hovered !== null)

  return (
    <div className={hovering ? 'atlas-canvas is-hovering' : 'atlas-canvas'}>
      <Canvas shadows="percentage" camera={{ position: HOME_CAMERA, fov: 40, near: 0.1, far: 300 }} dpr={[1, 2]}>
        <Backdrop />
        {/* Fog starts just in front of the cell at the home view, so its far side recedes. */}
        <fog attach="fog" args={[BACKGROUND, 26, 62]} />
        <Lighting />
        <CameraRig />
        <CellOverview />
        <LabelProjector />
        <Effects />
      </Canvas>
    </div>
  )
}

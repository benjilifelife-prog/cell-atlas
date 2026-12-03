import { Environment, Lightformer } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useAtlasStore } from '../state/useAtlasStore'
import { CameraRig } from './CameraRig'
import { CellOverview } from './CellOverview'
import { HOME_CAMERA } from './cellLayout'
import { Effects } from './Effects'
import { LabelProjector } from './LabelProjector'
import { BACKGROUND } from './palette'

/** Soft studio lighting built from light panels, so nothing has to be downloaded. */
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
        <Lightformer form="rect" intensity={2} color="#ffd9b8" position={[12, 2, -8]} rotation-y={-Math.PI / 2} scale={10} />
        <Lightformer form="rect" intensity={1.5} color="#8fd8ff" position={[-12, -2, 6]} rotation-y={Math.PI / 2} scale={12} />
        <Lightformer form="rect" intensity={0.8} color="#4a6cff" position={[0, -12, 0]} rotation-x={-Math.PI / 2} scale={16} />
      </Environment>
    </>
  )
}

export function AtlasCanvas() {
  const hovering = useAtlasStore((state) => state.hovered !== null)

  return (
    <div className={hovering ? 'atlas-canvas is-hovering' : 'atlas-canvas'}>
      <Canvas shadows="percentage" camera={{ position: HOME_CAMERA, fov: 40, near: 0.1, far: 300 }} dpr={[1, 2]}>
        <color attach="background" args={[BACKGROUND]} />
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

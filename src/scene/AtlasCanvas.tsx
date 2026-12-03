import { Canvas } from '@react-three/fiber'
import { useAtlasStore } from '../state/useAtlasStore'
import { CameraRig } from './CameraRig'
import { CellOverview } from './CellOverview'
import { HOME_CAMERA } from './cellLayout'
import { LabelProjector } from './LabelProjector'

export function AtlasCanvas() {
  const hovering = useAtlasStore((state) => state.hovered !== null)

  return (
    <div className={hovering ? 'atlas-canvas is-hovering' : 'atlas-canvas'}>
      <Canvas camera={{ position: HOME_CAMERA, fov: 40, near: 0.1, far: 300 }} dpr={[1, 2]}>
        <ambientLight intensity={0.7} />
        <hemisphereLight args={['#cfe0ff', '#1b1436', 0.9]} />
        <directionalLight position={[14, 22, 16]} intensity={2.2} />
        <directionalLight position={[-18, -6, -12]} intensity={0.7} color="#8fb2ff" />
        <CameraRig />
        <CellOverview />
        <LabelProjector />
      </Canvas>
    </div>
  )
}

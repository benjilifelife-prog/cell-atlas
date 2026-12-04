import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { qualityPinnedLow, useAtlasStore } from '../state/useAtlasStore'
import { useViewStore } from '../state/useViewStore'
import { Backdrop } from './Backdrop'
import { CameraRig } from './CameraRig'
import { CellOverview } from './CellOverview'
import { CAMERA_FOV, HOME_CAMERA } from './cellLayout'
import { Effects } from './Effects'
import { LabelProjector } from './LabelProjector'
import { MotionClock } from './motion'
import { BACKGROUND } from './palette'
import { showStats, StatsReporter } from './Stats'
import { ChromatinScene } from './views/ChromatinScene'
import { CycleScene } from './views/CycleScene'
import { EmCellScene } from './views/EmCellScene'
import { KinesinRide } from './views/KinesinRide'
import { LobuleScene } from './views/LobuleScene'
import { MitosisScene } from './views/MitosisScene'
import { OpticalSection } from './views/OpticalSection'
import { ScalesScene } from './views/ScalesScene'

/**
 * A white key light, plus coloured light panels for reflections: cyan from one side and
 * pink from the other, so surfaces pick up two tones. Nothing has to be downloaded.
 */
function Lighting({ shadows }: { shadows: boolean }) {
  return (
    <>
      <directionalLight
        position={[14, 22, 16]}
        intensity={2.6}
        castShadow={shadows}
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
  const quality = useAtlasStore((state) => state.quality)
  const setQuality = useAtlasStore((state) => state.setQuality)
  const high = quality === 'high'
  const view = useViewStore((state) => state.view)
  const riding = useViewStore((state) => state.riding)
  const microscope = useViewStore((state) => state.microscope)
  const sectioning = useViewStore((state) => state.microscope && state.section !== null)

  return (
    <div className={hovering ? 'atlas-canvas is-hovering' : 'atlas-canvas'}>
      <Canvas shadows="percentage" camera={{ position: HOME_CAMERA, fov: CAMERA_FOV, near: 0.1, far: 300 }} dpr={high ? [1, 2] : 1}>
        {/*
          If the frame rate stays under 24 for five seconds, drop to low quality (no shadows
          or ambient occlusion, lower resolution). The bar is set below 30 on purpose:
          browsers cap the frame rate at 30 when saving power, and that is not a sign of
          struggling. It is also slow to act, so that the brief stutter of flying into an
          organelle does not trigger it, and it never switches back by itself: the toolbar
          offers that instead.
        */}
        {!qualityPinnedLow && (
          <PerformanceMonitor ms={500} iterations={10} bounds={() => [24, 1000]} onDecline={() => setQuality('low')} />
        )}
        <MotionClock />
        {/* A fluorescence image is light on a dark field: no sky behind it. */}
        {!microscope && <Backdrop />}
        {/* Fog starts just in front of the cell at the home view, so its far side recedes. The other views are seen from further off. */}
        <fog attach="fog" args={view === 'cell' ? [BACKGROUND, 26, 62] : [BACKGROUND, 80, 190]} />
        <Lighting shadows={high && !microscope} />
        <CameraRig />
        {view === 'cell' && <CellOverview />}
        {view === 'em' && <EmCellScene />}
        {view === 'cycle' && <CycleScene />}
        {view === 'chromatin' && <ChromatinScene />}
        {view === 'mitosis' && <MitosisScene />}
        {view === 'lobule' && <LobuleScene />}
        {view === 'scales' && <ScalesScene />}
        {riding && <KinesinRide />}
        {sectioning && <OpticalSection />}
        <LabelProjector />
        <Effects ambientOcclusion={high && !microscope} glow={microscope} />
        {showStats && <StatsReporter />}
      </Canvas>
    </div>
  )
}

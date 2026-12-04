import { useEffect } from 'react'
import { AtlasCanvas } from './scene/AtlasCanvas'
import { useAtlasStore } from './state/useAtlasStore'
import { useViewStore } from './state/useViewStore'
import { Breadcrumb } from './ui/Breadcrumb'
import { LabPanel } from './ui/LabPanel'
import { LinkLabels } from './ui/LinkLabels'
import { OrganelleLabels } from './ui/OrganelleLabels'
import { ReactionBadges } from './ui/ReactionBadges'
import { ReactionPanel } from './ui/ReactionPanel/ReactionPanel'
import { ReviewPanel } from './ui/Review/ReviewPanel'
import { useReviewStore } from './state/useReviewStore'
import { showStats, StatsOverlay } from './scene/Stats'
import { Sidebar } from './ui/Sidebar/Sidebar'
import { StatusChips } from './ui/StatusChips'
import { Toolbar } from './ui/Toolbar'
import { ChromatinPanel } from './ui/views/ChromatinPanel'
import { CyclePanel } from './ui/views/CyclePanel'
import { EmPanel } from './ui/views/EmPanel'
import { LobulePanel } from './ui/views/LobulePanel'
import { MicroscopePanel } from './ui/views/MicroscopePanel'
import { MitosisPanel } from './ui/views/MitosisPanel'
import { RidePanel } from './ui/views/RidePanel'
import { ScalesPanel } from './ui/views/ScalesPanel'

export function App() {
  const stepBack = useAtlasStore((state) => state.stepBack)
  const view = useViewStore((state) => state.view)
  const riding = useViewStore((state) => state.riding)
  const microscope = useViewStore((state) => state.microscope)
  // The cell's own panels and labels step aside for the other views and for sightseeing.
  const exploring = view === 'cell' && !riding && !microscope
  const reviewing = useReviewStore((state) => state.open)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const { riding, microscope, setRiding, setMicroscope } = useViewStore.getState()
      if (riding) setRiding(false)
      else if (microscope) setMicroscope(false)
      else stepBack()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stepBack])

  return (
    <div className="app">
      <AtlasCanvas />
      {exploring && (
        <>
          <OrganelleLabels />
          <ReactionBadges />
          <LinkLabels />
          {reviewing ? <ReviewPanel /> : <Sidebar />}
          <ReactionPanel />
          <LabPanel />
          <StatusChips />
        </>
      )}
      <Breadcrumb />
      <RidePanel />
      <MicroscopePanel />
      {view === 'em' && <EmPanel />}
      {view === 'cycle' && <CyclePanel />}
      {view === 'chromatin' && <ChromatinPanel />}
      {view === 'mitosis' && <MitosisPanel />}
      {view === 'lobule' && <LobulePanel />}
      {view === 'scales' && <ScalesPanel />}
      <Toolbar />
      {showStats && <StatsOverlay />}
    </div>
  )
}

import { useEffect } from 'react'
import { AtlasCanvas } from './scene/AtlasCanvas'
import { useAtlasStore } from './state/useAtlasStore'
import { Breadcrumb } from './ui/Breadcrumb'
import { LabPanel } from './ui/LabPanel'
import { LinkLabels } from './ui/LinkLabels'
import { OrganelleLabels } from './ui/OrganelleLabels'
import { ReactionBadges } from './ui/ReactionBadges'
import { ReactionPanel } from './ui/ReactionPanel/ReactionPanel'
import { showStats, StatsOverlay } from './scene/Stats'
import { Sidebar } from './ui/Sidebar/Sidebar'
import { StatusChips } from './ui/StatusChips'
import { Toolbar } from './ui/Toolbar'

export function App() {
  const stepBack = useAtlasStore((state) => state.stepBack)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stepBack()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stepBack])

  return (
    <div className="app">
      <AtlasCanvas />
      <OrganelleLabels />
      <ReactionBadges />
      <LinkLabels />
      <Breadcrumb />
      <StatusChips />
      <Sidebar />
      <ReactionPanel />
      <LabPanel />
      <Toolbar />
      {showStats && <StatsOverlay />}
    </div>
  )
}

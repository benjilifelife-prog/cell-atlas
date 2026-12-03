import { useEffect } from 'react'
import { AtlasCanvas } from './scene/AtlasCanvas'
import { useAtlasStore } from './state/useAtlasStore'
import { Breadcrumb } from './ui/Breadcrumb'
import { OrganelleCard } from './ui/OrganelleCard'
import { OrganelleLabels } from './ui/OrganelleLabels'
import { ReactionBadges } from './ui/ReactionBadges'
import { ReactionPanel } from './ui/ReactionPanel/ReactionPanel'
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
      <Breadcrumb />
      <OrganelleCard />
      <ReactionPanel />
      <Toolbar />
    </div>
  )
}

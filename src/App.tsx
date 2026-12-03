import { useEffect } from 'react'
import { AtlasCanvas } from './scene/AtlasCanvas'
import { useAtlasStore } from './state/useAtlasStore'
import { Breadcrumb } from './ui/Breadcrumb'
import { OrganelleCard } from './ui/OrganelleCard'
import { OrganelleLabels } from './ui/OrganelleLabels'
import { Toolbar } from './ui/Toolbar'

export function App() {
  const clearFocus = useAtlasStore((state) => state.clearFocus)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') clearFocus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [clearFocus])

  return (
    <div className="app">
      <AtlasCanvas />
      <OrganelleLabels />
      <Breadcrumb />
      <OrganelleCard />
      <Toolbar />
    </div>
  )
}

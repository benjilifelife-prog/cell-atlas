import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { useAtlasStore } from '../state/useAtlasStore'

// Open the app with ?stats in the address to see frame rate and rendering load.
export const showStats = new URLSearchParams(window.location.search).has('stats')

const REPORT_EVERY = 0.5
let readout: HTMLElement | null = null

/** The readout itself, part of the page. */
export function StatsOverlay() {
  return (
    <output
      className="stats"
      ref={(element) => {
        readout = element
      }}
    />
  )
}

/** Measures inside the canvas and writes to the readout twice a second. */
export function StatsReporter() {
  const gl = useThree((state) => state.gl)
  const elapsed = useRef(0)
  const frames = useRef(0)

  // A frame is drawn in several passes. Count across all of them instead of only the last.
  useEffect(() => {
    gl.info.autoReset = false
    return () => {
      gl.info.autoReset = true
    }
  }, [gl])

  useFrame((_, delta) => {
    // Totals still hold the previous frame's work at this point; read them, then start over.
    const { calls, triangles } = gl.info.render
    gl.info.reset()
    elapsed.current += delta
    frames.current += 1
    if (elapsed.current < REPORT_EVERY || !readout) return
    const fps = Math.round(frames.current / elapsed.current)
    const { quality } = useAtlasStore.getState()
    readout.textContent = `${fps} fps · ${calls} draw calls · ${(triangles / 1000).toFixed(0)}k triangles · ${quality} quality`
    elapsed.current = 0
    frames.current = 0
  })

  return null
}

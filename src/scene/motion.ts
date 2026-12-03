import { useFrame } from '@react-three/fiber'
import { useAtlasStore } from '../state/useAtlasStore'

/**
 * Animation time in seconds, shared by everything that moves. It is a shader uniform
 * object, so materials can use it directly. It stands still while motion is switched off,
 * which freezes every animation that is driven by it.
 */
export const motionTime = { value: 0 }

/** Advances the shared animation time. Mounted once, inside the canvas. */
export function MotionClock() {
  useFrame((_, delta) => {
    // Cap the step so that a stalled tab does not make everything jump when it resumes.
    if (useAtlasStore.getState().motion) motionTime.value += Math.min(delta, 0.1)
  })
  return null
}

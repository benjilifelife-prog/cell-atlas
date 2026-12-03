import { CENTROSOME, inViewCorridor, PERINUCLEAR_CLEARANCE } from './cellLayout'
import { microtubulePaths } from './geometry/cytoskeleton'

/**
 * The routes of the overview's microtubules, from the centrosome out to the cell cortex.
 * They are kept out of the line of sight between the home camera and the nucleus.
 */
export const microtubuleRoutes = microtubulePaths(CENTROSOME.center, PERINUCLEAR_CLEARANCE, (p) => inViewCorridor(p))

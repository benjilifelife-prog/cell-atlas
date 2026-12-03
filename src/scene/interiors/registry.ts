import type { ComponentType } from 'react'
import type { FocusTarget, Vec3 } from '../../state/useAtlasStore'
import { CentrosomeInterior } from './CentrosomeInterior'
import { CUT_FACE_VIEW } from './cutFaces'
import { CytoskeletonInterior } from './CytoskeletonInterior'
import { CytosolInterior } from './CytosolInterior'
import { EndosomeInterior } from './EndosomeInterior'
import { GlycogenInterior } from './GlycogenInterior'
import { GolgiInterior } from './GolgiInterior'
import { LipidDropletInterior } from './LipidDropletInterior'
import { LysosomeInterior } from './LysosomeInterior'
import { MitochondrionInterior } from './MitochondrionInterior'
import { NucleolusInterior } from './NucleolusInterior'
import { NucleusInterior } from './NucleusInterior'
import { PeroxisomeInterior } from './PeroxisomeInterior'
import { PlasmaMembraneInterior } from './PlasmaMembraneInterior'
import { RibosomeInterior } from './RibosomeInterior'
import { RoughErInterior } from './RoughErInterior'
import { SmoothErInterior } from './SmoothErInterior'
import { VesicleInterior } from './VesicleInterior'

export interface Interior {
  /** Drawn while the organelle is focused. It places the organelle's reaction markers. */
  Component: ComponentType<{ focus: FocusTarget }>
  /**
   * True if the interior stands in for the organelle's overview shape, which then fades
   * out with everything else. False if it only adds to a shape that stays as it is.
   */
  replacesOverview: boolean
  /**
   * Direction from the organelle to the camera, for an interior that is fixed in place
   * and must be seen from one side. Otherwise the camera flies straight in.
   */
  view?: Vec3
}

const magnified = (Component: Interior['Component']): Interior => ({ Component, replacesOverview: true })

/** Interior view per organelle id (ids come from data/organelles.json). */
export const interiors: Record<string, Interior> = {
  'plasma-membrane': magnified(PlasmaMembraneInterior),
  cytosol: magnified(CytosolInterior),
  nucleus: { Component: NucleusInterior, replacesOverview: false, view: CUT_FACE_VIEW },
  nucleolus: { Component: NucleolusInterior, replacesOverview: true, view: CUT_FACE_VIEW },
  'rough-er': magnified(RoughErInterior),
  'smooth-er': magnified(SmoothErInterior),
  golgi: magnified(GolgiInterior),
  mitochondrion: magnified(MitochondrionInterior),
  lysosome: magnified(LysosomeInterior),
  peroxisome: magnified(PeroxisomeInterior),
  ribosome: magnified(RibosomeInterior),
  cytoskeleton: magnified(CytoskeletonInterior),
  centrosome: magnified(CentrosomeInterior),
  endosome: magnified(EndosomeInterior),
  vesicle: magnified(VesicleInterior),
  'lipid-droplet': magnified(LipidDropletInterior),
  glycogen: magnified(GlycogenInterior),
}

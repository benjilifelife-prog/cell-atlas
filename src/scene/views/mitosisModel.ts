import { Quaternion, Vector3 } from 'three'
import { type ExperimentId, type MicrotubuleKind, stageProgress, stageStart } from '../../data/mitosis'
import { mulberry32, randomUnitVector } from '../geometry/seededRandom'

// The choreography of a dividing cell as a pure function of time. Everything the scene
// draws (the cell's outline, the spindle poles, each chromatid, each microtubule) is
// computed here from a timeline position t in [0, 1], so the animation can be scrubbed.
// The spindle axis is x; the cell divides across the plane x = 0.

export const CHROMOSOMES = 12
const CELL_RADIUS = 7
// Radius of each daughter, which has half the volume.
const DAUGHTER_RADIUS = CELL_RADIUS * 0.794
const NUCLEUS_RADIUS = 3
export const DAUGHTER_NUCLEUS_RADIUS = 2.3
const PLATE_RADIUS = 2.6
const POLE_DISTANCE = 4.2
const SISTER_GAP = 0.15
const ASTERS = 9
const INTERPOLARS = 6

const smooth = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const X_AXIS = new Vector3(1, 0, 0)
const Y_AXIS = new Vector3(0, 1, 0)

const rng = mulberry32(77)
// Where each chromosome lies in the interphase nucleus, where it sits on the metaphase
// plate, how it is turned, and when in prometaphase it is captured.
const chromosomes = Array.from({ length: CHROMOSOMES }, (_, i) => {
  const angle = i * 2.39996
  const ring = PLATE_RADIUS * Math.sqrt((i + 0.5) / CHROMOSOMES)
  return {
    scattered: randomUnitVector(rng).multiplyScalar(0.5 + rng() * 1.7),
    plate: new Vector3(0, ring * Math.cos(angle), ring * Math.sin(angle)),
    loose: new Quaternion().setFromUnitVectors(Y_AXIS, randomUnitVector(rng)),
    // On the plate the arms lie across the spindle axis.
    aligned: new Quaternion().setFromUnitVectors(Y_AXIS, new Vector3(0, Math.cos(angle * 3), Math.sin(angle * 3))),
    capture: 0.05 + rng() * 0.5,
    phase: rng() * Math.PI * 2,
  }
})
// With one pole only, the chromosomes gather in a rosette around it, arms outward.
const rosette = chromosomes.map((_, i) => {
  const y = 1 - (2 * (i + 0.5)) / CHROMOSOMES
  const angle = i * 2.39996
  const outward = new Vector3(Math.cos(angle) * Math.sqrt(1 - y * y), y, Math.sin(angle) * Math.sqrt(1 - y * y))
  return { outward, aligned: new Quaternion().setFromUnitVectors(Y_AXIS, outward), across: new Vector3().crossVectors(outward, Math.abs(outward.x) < 0.9 ? X_AXIS : Y_AXIS).normalize() }
})
const ROSETTE_RADIUS = 2.5
// The chromosome that is caught from one pole only in the "unattached" experiment, and where it waits.
const STRAY = CHROMOSOMES - 1
const STRAY_PLACE = new Vector3(2.5, 1.7, 1)
const trailing = new Quaternion().setFromUnitVectors(Y_AXIS, X_AXIS)
const asterDirections = Array.from({ length: ASTERS }, () => {
  const direction = randomUnitVector(rng)
  // Astral microtubules point away from the spindle, toward the cortex.
  direction.x = Math.abs(direction.x) * 0.9 + 0.25
  return direction.normalize()
})
const interphaseDirections = Array.from({ length: ASTERS * 2 }, () => randomUnitVector(rng))

export interface Chromatid {
  position: Vector3
  quaternion: Quaternion
  /** Thickness and length relative to a fully condensed chromatid. */
  thickness: number
  length: number
  kinetochore: Vector3
}

export interface MitosisState {
  /** Distance between the centres of the two lobes of the cell, and their radius. */
  separation: number
  lobeRadius: number
  /** Squash of the cell along y: below 1 while it is spread out in interphase. */
  flatness: number
  /** Radius of the cell at its equator: the cleavage furrow once the lobes part. */
  furrowRadius: number
  /** 0 to 1: how fully the contractile ring has assembled. */
  ring: number
  poles: [Vector3, Vector3]
  /** Opacity of the mother nucleus's envelope, and of the daughters'. */
  envelope: number
  daughterEnvelope: number
  nuclei: [Vector3, Vector3]
  /** Two per chromosome: the sister going to the -x pole, then the one going to +x. */
  chromatids: Chromatid[]
  microtubules: Microtubule[]
  /** The kinetochore with no microtubule, when there is one. */
  unattached?: Vector3
  /** The cell is being held at the metaphase-to-anaphase transition. */
  arrested: boolean
}

export interface Microtubule {
  minus: Vector3
  plus: Vector3
  kind: MicrotubuleKind
}

export interface MitosisOptions {
  /** Cytokinesis regresses, leaving one cell with two nuclei. */
  fails?: boolean
  /** A fault in the spindle, which the checkpoint answers by holding the cell in metaphase. */
  experiment?: ExperimentId | null
}

/** How far along the timeline the cell can get: all the way, or to the end of metaphase if the checkpoint holds it. */
export const timeLimit = (options: MitosisOptions) => (options.experiment ? stageStart('anaphase') - 0.0005 : 1)

/** The outline of the cell: its radius about the spindle axis at position x along it. */
export function outlineRadius(state: MitosisState, x: number): number {
  const fromLobe = Math.abs(x) - state.separation / 2
  const inside = state.lobeRadius ** 2 - fromLobe ** 2
  // Between the lobe centres the outline never dips below the furrow.
  if (Math.abs(x) < state.separation / 2) return Math.max(Math.sqrt(Math.max(inside, 0)), state.furrowRadius)
  return Math.sqrt(Math.max(inside, 0))
}

/** Everything about the dividing cell at timeline position t. */
export function mitosisAt(time: number, { fails = false, experiment = null }: MitosisOptions = {}): MitosisState {
  const limit = timeLimit({ experiment })
  const t = Math.min(time, limit)
  const monopolar = experiment === 'monopolar'
  const prophase = stageProgress('prophase', t)
  const prometaphase = stageProgress('prometaphase', t)
  const anaphase = stageProgress('anaphase', t)
  const telophase = stageProgress('telophase', t)
  const cytokinesis = stageProgress('cytokinesis', t)
  const anaphaseA = smooth(Math.min(1, anaphase / 0.7))
  const reforming = smooth((telophase + cytokinesis) / 2)

  // The cell elongates in anaphase, furrows in telophase and pinches off in cytokinesis.
  const pinch = fails ? -7 * smooth(cytokinesis) : 3.9 * smooth(cytokinesis)
  const separation = Math.max(0, 3 * smooth(anaphase) + 4 * smooth(telophase) + pinch)
  const lobeRadius = lerp(CELL_RADIUS, DAUGHTER_RADIUS, smooth(Math.min(1, separation / 10.9)))
  const furrowRadius = Math.sqrt(Math.max(lobeRadius ** 2 - (separation / 2) ** 2, 0.35))

  // Daughter nuclei settle at the centre of each daughter, or side by side if division fails.
  const nucleusX = lerp(POLE_DISTANCE + 1.6 * smooth(anaphase) - 1.3, fails ? 2.6 : Math.max(separation / 2, 2.6), reforming)
  const nuclei: [Vector3, Vector3] = [new Vector3(-nucleusX, 0, 0), new Vector3(nucleusX, 0, 0)]

  // Centrosomes start together beside the nucleus, travel round it in prophase, and are
  // pushed further apart in anaphase B.
  // Without kinesin-5 they never part, and the pair settles at the middle of the cell instead.
  const swing = monopolar ? 0 : smooth(prophase) * (Math.PI / 2)
  const reach = lerp(NUCLEUS_RADIUS + 0.5, POLE_DISTANCE, smooth(prophase))
  const poleX = Math.max(Math.sin(swing) * reach + 1.6 * smooth(anaphase), reforming * (nucleusX + 2.4))
  const poleY = Math.cos(swing) * reach * (1 - reforming) * (monopolar ? 1 - smooth(prometaphase) : 1)
  const poles: [Vector3, Vector3] = [new Vector3(-poleX - 0.12, poleY, 0), new Vector3(poleX + 0.12, poleY, 0)]

  const condensed = smooth(prophase) * (1 - reforming)
  const chromatids: Chromatid[] = []
  const microtubules: Microtubule[] = []
  let unattached: Vector3 | undefined

  chromosomes.forEach((chromosome, index) => {
    const captured = smooth(Math.min(1, Math.max(0, (prometaphase - chromosome.capture) / 0.4)))
    // Before it settles on the plate a captured chromosome is tugged back and forth.
    const wobble = prometaphase > 0 && anaphase === 0 ? 0.45 * Math.sin(prometaphase * 22 + chromosome.phase) * (1 - captured) : 0
    const stray = experiment === 'unattached' && index === STRAY
    const { outward, aligned, across } = rosette[index]
    const destination = stray ? STRAY_PLACE : monopolar ? outward.clone().multiplyScalar(ROSETTE_RADIUS).setY(outward.y * ROSETTE_RADIUS + poleY) : chromosome.plate
    const onPlate = chromosome.scattered.clone().lerp(destination, captured)
    onPlate.x += wobble

    for (const side of [-1, 1]) {
      const position = onPlate.clone()
      if (monopolar) {
        // Sisters lie side by side, both facing the one pole.
        const quaternion = chromosome.loose.clone().slerp(aligned, captured)
        position.addScaledVector(across, side * SISTER_GAP)
        const kinetochore = position.clone().addScaledVector(outward, -0.14 * condensed * captured)
        chromatids.push({ position, quaternion, thickness: lerp(0.4, 1, condensed), length: lerp(1.7, 1, condensed), kinetochore })
        if (prometaphase > chromosome.capture) microtubules.push({ minus: poles[side < 0 ? 0 : 1], plus: kinetochore, kind: 'kinetochore' })
        continue
      }
      position.x += side * (SISTER_GAP + anaphaseA * (nucleusX - SISTER_GAP))
      // Chromatids gather toward the pole in anaphase, then spread through the new nucleus.
      const spread = lerp(1 - 0.5 * anaphaseA, 0.75, reforming)
      position.y *= spread
      position.z *= spread
      if (reforming > 0) position.x = lerp(position.x, side * nucleusX + chromosome.scattered.x * 0.7, reforming)

      const quaternion = chromosome.loose.clone().slerp(chromosome.aligned, captured)
      // Arms trail behind the kinetochore as a chromatid is drawn poleward.
      if (anaphaseA > 0) quaternion.slerp(trailing, 0.75 * anaphaseA * (1 - reforming))

      const kinetochore = position.clone()
      kinetochore.x += side * 0.14 * condensed
      chromatids.push({ position, quaternion, thickness: lerp(0.4, 1, condensed), length: lerp(1.7, 1, condensed), kinetochore })

      // Kinetochore microtubules: from capture until the spindle is dismantled. The stray
      // chromosome is held from the nearer pole only.
      const attached = prometaphase > chromosome.capture && telophase < 0.6
      if (attached && !(stray && side < 0)) microtubules.push({ minus: poles[side < 0 ? 0 : 1], plus: kinetochore, kind: 'kinetochore' })
      if (stray && side < 0 && condensed > 0.85) unattached = kinetochore
    }
  })

  if (prophase < 0.5) {
    // The interphase array: long microtubules from the centrosome pair out to the cell edge.
    const centre = poles[0].clone().lerp(poles[1], 0.5)
    const length = lerp(5.5, 1.2, smooth(prophase * 2))
    for (const direction of interphaseDirections) microtubules.push({ minus: centre, plus: centre.clone().addScaledVector(direction, length), kind: 'interphase' })
  } else {
    const astral = lerp(1.2, 2.4, smooth((prophase - 0.5) * 2)) + 1.2 * smooth(anaphase) - 1.4 * reforming
    const spindle = prometaphase > 0 && cytokinesis < 1 && !monopolar
    poles.forEach((pole, p) => {
      const side = p === 0 ? -1 : 1
      for (const direction of asterDirections) {
        microtubules.push({ minus: pole, plus: pole.clone().add(new Vector3(direction.x * side, direction.y, direction.z).multiplyScalar(astral)), kind: 'astral' })
      }
      if (!spindle) return
      // Interpolar microtubules overlap at the equator; the furrow squeezes them into a bundle.
      const bundle = Math.min(1.5, furrowRadius * 0.45)
      for (let i = 0; i < INTERPOLARS; i++) {
        const angle = (i / INTERPOLARS) * Math.PI * 2 + (p === 0 ? 0 : 0.5)
        const from = reforming > 0 ? new Vector3(side * lerp(poleX, 2.2, reforming), 0, 0) : pole
        const overlap = -side * lerp(0.2, 1, smooth(prometaphase))
        microtubules.push({ minus: from, plus: new Vector3(overlap, bundle * Math.cos(angle), bundle * Math.sin(angle)), kind: 'interpolar' })
      }
    })
  }

  return {
    separation,
    lobeRadius,
    flatness: lerp(0.78, 1, smooth(prophase)),
    furrowRadius,
    ring: fails ? smooth(telophase) * (1 - smooth(cytokinesis)) : smooth(telophase),
    poles,
    envelope: 1 - smooth(Math.min(1, prometaphase * 4)),
    daughterEnvelope: reforming,
    nuclei,
    chromatids,
    microtubules,
    unattached,
    arrested: limit < 1 && time >= limit,
  }
}

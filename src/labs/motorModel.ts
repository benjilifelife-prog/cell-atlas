import type { Rng } from '../scene/geometry/seededRandom'
import type { MotorSpec } from './labData'

// A two-headed motor walking hand over hand. Each ATP takes it through four stages
// (see `cycle` in the data) and moves its cargo one step. Stepping rate follows
// Michaelis–Menten kinetics in ATP, and stops when a non-hydrolysable analogue is bound.

/** Scene units per nanometre in the motor lab: one tubulin dimer (8 nm) is 0.17 units. */
export const UNITS_PER_NM = 0.17 / 8
/** Real motors take up to a hundred steps a second; they are shown this much slower so single steps can be followed. */
export const SLOW_MOTION = 0.02
/** Fraction of the cycle spent swinging the rear head forward. */
export const SWING = 0.4

export interface Walker {
  /** Where the front head stands, along the track. */
  front: number
  /** Progress through the current step, 0 to 1. */
  phase: number
  /** Length of the current step, nm. */
  step: number
}

export const createWalker = (motor: MotorSpec, start: number): Walker => ({ front: start, phase: 0, step: motor.stepNm[0] })

/** Steps a second at this ATP concentration (µM), at full speed. */
export function steppingRate(motor: MotorSpec, atp: number, analogue: boolean): number {
  return analogue ? 0 : (motor.maxStepsPerSecond * atp) / (atp + motor.km)
}

/** Advances the walker by dt seconds. Returns true when it completes a step. */
export function stepWalker(walker: Walker, motor: MotorSpec, atp: number, analogue: boolean, dt: number, rng: Rng): boolean {
  walker.phase += steppingRate(motor, atp, analogue) * SLOW_MOTION * dt
  if (walker.phase < 1) return false
  walker.phase -= 1
  walker.front += motor.direction * walker.step * UNITS_PER_NM
  walker.step = motor.stepNm[Math.floor(rng() * motor.stepNm.length)]
  return true
}

/** Which of the four stages of the step the walker is in. */
export const stageOf = (walker: Walker) => (walker.phase < SWING ? 0 : walker.phase < 0.6 ? 1 : walker.phase < 0.82 ? 2 : 3)

import { cellCycle, type ConditionId, type CyclinId, type LesionId, type OutcomeId, type PhaseId, type TransitionId } from '../../data/cellcycle'

// The cell cycle control system as rules. A cell's place in the cycle is a number from 0
// to 1 (0 is the start of G1). It moves forward until it reaches a gate that is shut.
// Whether each gate is open follows from the conditions and from which proteins the cell
// has lost, by the textbook scheme. Nothing here is drawn; the scene and panel read it.

export type Conditions = Record<ConditionId, boolean>
export type Lesions = Record<LesionId, boolean>

const total = cellCycle.phases.reduce((sum, phase) => sum + phase.drawn, 0)

/** Where each phase begins and ends, as fractions of the ring. */
export const phaseSpans = (() => {
  let from = 0
  return cellCycle.phases.map((phase) => {
    const span = { id: phase.id, from, to: from + phase.drawn / total }
    from = span.to
    return span
  })
})()

const spanOf = (id: PhaseId) => phaseSpans.find((span) => span.id === id)!

/** Where each gate stands on the cycle. */
export const gateAt = Object.fromEntries(
  cellCycle.transitions.map((transition) => {
    const span = spanOf(transition.phase)
    // A gate at the very end of a phase is placed just inside it.
    return [transition.id, span.from + (span.to - span.from) * Math.min(transition.at, 0.999)]
  }),
) as Record<TransitionId, number>

export function phaseAt(position: number): PhaseId {
  return (phaseSpans.find((span) => position < span.to) ?? phaseSpans.at(-1)!).id
}

export interface Gate {
  open: boolean
  /** Why it is shut, or what is wrong with it being open. */
  outcome?: OutcomeId
  /** Open, but only because a safeguard is missing. */
  unsafe?: boolean
}

/** The state of the three gates under the given conditions. */
export function gates(conditions: Conditions, lesions: Lesions): Record<TransitionId, Gate> {
  // G1-Cdk needs cyclin D, which needs mitogens, and is what the Cdk4/6 inhibitor blocks.
  const g1Cdk = conditions.mitogens && !lesions.cdk46
  // E2F is freed by G1-Cdk phosphorylating Rb, or by there being no Rb at all.
  const e2fFree = g1Cdk || lesions.rb
  // DNA damage raises p21 through p53; without p53 it cannot.
  const p21 = conditions.damage && !lesions.p53

  let start: Gate
  if (!e2fFree) start = { open: false, outcome: lesions.cdk46 && conditions.mitogens ? 'inhibitor' : 'g0' }
  else if (p21) start = { open: false, outcome: 'damage-g1' }
  else if (conditions.damage) start = { open: true, outcome: 'damage-ignored', unsafe: true }
  else if (lesions.rb && !g1Cdk) start = { open: true, outcome: 'rb-bypass', unsafe: true }
  else start = { open: true }

  // The checkpoint kinases act on Cdc25 directly, so this gate does not depend on p53.
  const g2m: Gate = conditions.damage ? { open: false, outcome: 'damage-g2' } : conditions.unreplicated ? { open: false, outcome: 'unreplicated' } : { open: true }
  const spindle: Gate = conditions.unattached ? { open: false, outcome: 'unattached' } : { open: true }
  return { start, g2m, spindle }
}

export interface CycleState {
  /** 0 to 1 round the cycle. */
  position: number
  /** The cell has left the cycle and is resting. */
  inG0: boolean
  /** How many times the cell has divided. */
  divisions: number
}

export const newCycle = (): CycleState => ({ position: 0, inG0: false, divisions: 0 })

/** What is happening to the cell now: moving, or stopped at a gate and why. */
export function statusOf(state: CycleState, conditions: Conditions, lesions: Lesions): { stoppedAt: TransitionId | 'g0' | null; outcome: OutcomeId } {
  const all = gates(conditions, lesions)
  if (state.inG0) return { stoppedAt: 'g0', outcome: 'g0' }
  for (const transition of cellCycle.transitions) {
    const gate = all[transition.id]
    const here = Math.abs(state.position - gateAt[transition.id]) < 1e-6
    if (here && !gate.open) return { stoppedAt: transition.id, outcome: gate.outcome! }
  }
  // Past the restriction point with the mitogens gone: committed to finishing.
  if (!conditions.mitogens && !lesions.rb && state.position > gateAt.start) return { stoppedAt: null, outcome: 'committed' }
  const unsafe = cellCycle.transitions.map((transition) => all[transition.id]).find((gate) => gate.unsafe)
  return { stoppedAt: null, outcome: unsafe?.outcome ?? 'cycling' }
}

/** Moves the cell on by `amount` of a cycle, stopping at any shut gate. */
export function advance(state: CycleState, amount: number, conditions: Conditions, lesions: Lesions): CycleState {
  const all = gates(conditions, lesions)
  if (state.inG0) {
    // A resting cell re-enters at the start of G1 once the restriction point can be passed.
    return all.start.open || all.start.outcome === 'damage-g1' ? { ...state, inG0: false, position: 0 } : state
  }
  let target = state.position + amount
  for (const transition of cellCycle.transitions) {
    const at = gateAt[transition.id]
    if (state.position <= at && target > at && !all[transition.id].open) {
      // A cell with no drive toward S phase does not wait at the gate; it withdraws to G0.
      if (transition.id === 'start' && all.start.outcome === 'g0') return { ...state, inG0: true, position: at }
      target = at
    }
  }
  if (target >= 1) return { position: target - 1, inG0: false, divisions: state.divisions + 1 }
  return { ...state, position: target }
}

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
/** 0 before `from`, 1 after `to`, rising smoothly between. */
const rise = (position: number, from: number, to: number) => smooth((position - from) / (to - from))

/** How much of each cyclin there is at a place in the cycle, from 0 to 1. */
export function cyclinLevels(position: number, conditions: Conditions): Record<CyclinId, number> {
  const g1 = spanOf('g1')
  const s = spanOf('s')
  const g2 = spanOf('g2')
  const m = spanOf('m')
  const anaphase = gateAt.spindle
  return {
    // The G1 cyclin is made for as long as mitogens are present.
    g1: conditions.mitogens ? 1 : 0,
    g1s: rise(position, g1.from + (g1.to - g1.from) * 0.6, g1.to) * (1 - rise(position, s.from, s.from + (s.to - s.from) * 0.35)),
    s: rise(position, g1.to - 0.02, s.from + (s.to - s.from) * 0.3) * (1 - rise(position, m.from, m.from + (m.to - m.from) * 0.3)),
    m: rise(position, s.to - 0.03, g2.to) * (1 - rise(position, anaphase, anaphase + 0.012)),
  }
}

/** Whether each cyclin–Cdk is active, which is not the same as its cyclin being present. */
export function cdkActivity(state: CycleState, conditions: Conditions, lesions: Lesions): Record<CyclinId, number> {
  const levels = cyclinLevels(state.position, conditions)
  if (state.inG0) return { g1: lesions.cdk46 ? 0 : levels.g1, g1s: 0, s: 0, m: 0 }
  const p21 = conditions.damage && !lesions.p53
  return {
    g1: lesions.cdk46 ? 0 : levels.g1,
    g1s: p21 ? 0 : levels.g1s,
    s: p21 ? 0 : levels.s,
    // M-cyclin piles up through G2, but Wee1 keeps M-Cdk off until the G2/M gate is passed.
    m: state.position > gateAt.g2m ? levels.m : 0,
  }
}

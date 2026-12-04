import { describe, expect, it } from 'vitest'
import { advance, cdkActivity, type Conditions, type CycleState, cyclinLevels, gateAt, gates, type Lesions, newCycle, phaseAt, statusOf } from './cycleModel'

const healthy: Conditions = { mitogens: true, damage: false, unreplicated: false, unattached: false }
const intact: Lesions = { rb: false, p53: false, cdk46: false }

/** Runs the cell for two whole cycles' worth of small steps. */
function run(conditions: Conditions, lesions: Lesions, from: CycleState = newCycle()) {
  let state = from
  for (let i = 0; i < 2000; i++) state = advance(state, 0.001, conditions, lesions)
  return state
}

describe('cell cycle control', () => {
  it('puts the gates in order: restriction point in G1, then G2/M, then the spindle checkpoint in M', () => {
    expect(gateAt.start).toBeLessThan(gateAt.g2m)
    expect(gateAt.g2m).toBeLessThan(gateAt.spindle)
    expect(phaseAt(gateAt.start)).toBe('g1')
    expect(phaseAt(gateAt.spindle)).toBe('m')
  })

  it('lets a healthy cell with mitogens divide again and again', () => {
    expect(run(healthy, intact).divisions).toBe(2)
    expect(statusOf(newCycle(), healthy, intact).outcome).toBe('cycling')
  })

  it('sends a cell without mitogens to G0, and brings it back when they return', () => {
    const resting = run({ ...healthy, mitogens: false }, intact)
    expect(resting.inG0).toBe(true)
    expect(resting.divisions).toBe(0)
    expect(run(healthy, intact, resting).divisions).toBeGreaterThan(0)
  })

  it('lets a cell that has passed the restriction point finish the cycle without mitogens', () => {
    const committed: CycleState = { position: gateAt.start + 0.01, inG0: false, divisions: 0 }
    expect(statusOf(committed, { ...healthy, mitogens: false }, intact).outcome).toBe('committed')
    const after = run({ ...healthy, mitogens: false }, intact, committed)
    expect(after.divisions).toBe(1)
    expect(after.inG0).toBe(true)
  })

  it('stops a damaged cell in G1 through p53, and lets it through unsafely when p53 is lost', () => {
    const damaged = { ...healthy, damage: true }
    const stopped = run(damaged, intact)
    expect(stopped.position).toBeCloseTo(gateAt.start)
    expect(statusOf(stopped, damaged, intact).outcome).toBe('damage-g1')
    const start = gates(damaged, { ...intact, p53: true }).start
    expect(start).toMatchObject({ open: true, unsafe: true, outcome: 'damage-ignored' })
  })

  it('still stops a damaged cell at G2/M when p53 is lost', () => {
    const damaged = { ...healthy, damage: true }
    const state = run(damaged, { ...intact, p53: true })
    expect(state.position).toBeCloseTo(gateAt.g2m)
    expect(statusOf(state, damaged, { ...intact, p53: true }).outcome).toBe('damage-g2')
  })

  it('holds the cell in metaphase while a chromosome is unattached', () => {
    const state = run({ ...healthy, unattached: true }, intact)
    expect(state.position).toBeCloseTo(gateAt.spindle)
    expect(state.divisions).toBe(0)
  })

  it('stops the cell in G1 with a Cdk4/6 inhibitor, unless Rb is lost', () => {
    const drug = { ...intact, cdk46: true }
    expect(gates(healthy, drug).start).toMatchObject({ open: false, outcome: 'inhibitor' })
    expect(gates(healthy, { ...drug, rb: true }).start.open).toBe(true)
    // Without Rb the cell also divides with no mitogens at all.
    expect(run({ ...healthy, mitogens: false }, { ...intact, rb: true }).divisions).toBe(2)
  })

  it('has M-cyclin present through G2 but M-Cdk active only after the G2/M gate', () => {
    const lateG2: CycleState = { position: gateAt.g2m - 0.02, inG0: false, divisions: 0 }
    expect(cyclinLevels(lateG2.position, healthy).m).toBeGreaterThan(0.7)
    expect(cdkActivity(lateG2, healthy, intact).m).toBe(0)
    const metaphase: CycleState = { ...lateG2, position: gateAt.spindle - 0.005 }
    expect(cdkActivity(metaphase, healthy, intact).m).toBeGreaterThan(0.9)
    // And M-cyclin is gone once anaphase begins.
    expect(cyclinLevels(gateAt.spindle + 0.02, healthy).m).toBeLessThan(0.05)
  })
})

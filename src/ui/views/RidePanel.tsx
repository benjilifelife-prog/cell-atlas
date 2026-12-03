import { useEffect, useState } from 'react'
import { viewData } from '../../data/views'
import { rideReadout } from '../../scene/views/KinesinRide'
import { useViewStore } from '../../state/useViewStore'

const FACT_SECONDS = 4.5
const { ride } = viewData

/** Heads-up display for the kinesin ride: distance, steps and ATP so far, and a fact at a time. */
export function RidePanel() {
  const riding = useViewStore((state) => state.riding)
  const setRiding = useViewStore((state) => state.setRiding)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!riding) return
    setSeconds(0)
    const started = performance.now()
    const timer = setInterval(() => setSeconds((performance.now() - started) / 1000), 200)
    return () => clearInterval(timer)
  }, [riding])
  if (!riding) return null

  const steps = Math.round((rideReadout.micrometres * 1000) / ride.stepNanometres)
  const fact = ride.facts[Math.floor(seconds / FACT_SECONDS) % ride.facts.length]

  return (
    <section className="ride-panel" aria-label={ride.name}>
      <div className="ride-numbers">
        <div className="lab-readout">
          <strong>{rideReadout.micrometres.toFixed(1)} µm</strong>
          <span>of {rideReadout.total.toFixed(1)} µm to the cell edge</span>
        </div>
        <div className="lab-readout">
          <strong>{steps.toLocaleString()}</strong>
          <span>steps, and ATP used</span>
        </div>
        <div className="lab-readout">
          <strong>{seconds.toFixed(0)} s</strong>
          <span>at real speed</span>
        </div>
      </div>
      <p>{rideReadout.arrived ? 'Arrived under the plasma membrane. Here the vesicle would be handed to myosin V for the last stretch through the actin cortex.' : fact}</p>
      <button type="button" className="step-button is-primary" onClick={() => setRiding(false)}>
        {rideReadout.arrived ? 'Back to the cell' : 'End ride'}
      </button>
    </section>
  )
}

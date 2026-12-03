import type { CSSProperties } from 'react'
import type { Reaction } from '../../data/schema'

const STAGGER_SECONDS = 0.12

function Tokens({ names, role }: { names: string[]; role: 'substrate' | 'product' }) {
  return (
    <div className="reaction-animation-side">
      {names.map((name, i) => (
        <span
          key={name}
          className={`reaction-token is-${role}`}
          style={{ animationDelay: `${i * STAGGER_SECONDS}s` } as CSSProperties}
        >
          {name}
        </span>
      ))}
    </div>
  )
}

/**
 * Looping picture of the reaction: the substrates move into the enzyme, the enzyme
 * pulses, and the products leave. Built from the reaction's own lists, so it needs no
 * per-reaction artwork. The timing lives in the CSS keyframes.
 */
export function ReactionAnimation({ reaction }: { reaction: Reaction }) {
  return (
    // Keyed so the loop restarts from the beginning when another reaction is opened.
    <div className="reaction-animation" key={reaction.id} aria-hidden="true">
      <Tokens names={reaction.substrates} role="substrate" />
      <div className="reaction-enzyme">
        <span>{reaction.enzyme.gene ?? 'enzyme'}</span>
      </div>
      <Tokens names={reaction.products} role="product" />
    </div>
  )
}

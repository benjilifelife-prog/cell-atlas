import { pinTo } from '../../scene/screenAnchors'

/** A plain label pinned to a named point that a scene publishes. */
export function SceneLabel({ at, children }: { at: string; children: string }) {
  return (
    <div className="screen-anchor has-dot" ref={pinTo(at)}>
      <span className="scene-label">{children}</span>
    </div>
  )
}

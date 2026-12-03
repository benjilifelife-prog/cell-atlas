import type { Atlas } from '../data/atlas'

// The browser's side of the tutor: sending a conversation to the local server, reading
// the answer as it streams back, and turning the model's citation tags into links.

export interface TutorTurn {
  role: 'user' | 'assistant'
  content: string
}

/** One JSON object per line from the server. */
export type TutorEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; model: string; cached: number; input: number; output: number }
  | { type: 'declined' }
  | { type: 'error'; message: string }

export type CitationKind = 'reaction' | 'perturbation' | 'organelle' | 'journey' | 'structure'
const KINDS: Record<string, CitationKind> = { r: 'reaction', p: 'perturbation', o: 'organelle', j: 'journey', s: 'structure' }

export type Segment = { type: 'text'; text: string } | { type: 'citation'; kind: CitationKind; id: string }

/** What the tutor may cite: the ids the app can actually take the reader to. */
export interface Citable {
  reaction: (id: string) => boolean
  perturbation: (id: string) => boolean
  organelle: (id: string) => boolean
  journey: (id: string) => boolean
  structure: (id: string) => boolean
}

const TAG = /\[\[([rpojs]):([A-Za-z0-9-]+)\]\]/g

/**
 * Splits an answer into plain text and citations. A tag whose id the app does not know
 * is dropped, so a mistaken citation never becomes a dead link. An unfinished tag at the
 * end of a partly streamed answer is held back until the rest of it arrives.
 */
export function parseAnswer(answer: string, citable: Citable): Segment[] {
  const complete = answer.replace(/\[(\[([rpojs](:[A-Za-z0-9-]*\]?)?)?)?$/, '')
  const segments: Segment[] = []
  let last = 0
  for (const match of complete.matchAll(TAG)) {
    const kind = KINDS[match[1]]
    const id = match[2]
    if (match.index > last) segments.push({ type: 'text', text: complete.slice(last, match.index) })
    if (citable[kind](id)) segments.push({ type: 'citation', kind, id })
    last = match.index + match[0].length
  }
  if (last < complete.length) segments.push({ type: 'text', text: complete.slice(last) })
  return segments
}

/** Citations against the atlas alone, for callers that have nothing else loaded. */
export const reactionsOnly = (atlas: Atlas): Citable => ({
  reaction: (id) => atlas.reactionById.has(id),
  organelle: (id) => atlas.organelleById.has(id),
  perturbation: () => false,
  journey: () => false,
  structure: () => false,
})

/** What the app tells the tutor about the current view. Values are ids. */
export type ViewContext = Partial<Record<'view' | 'organelle' | 'reaction' | 'perturbation' | 'metabolicState' | 'labTab' | 'structure' | 'sidebar', string>>

/**
 * Sends the conversation and calls `onEvent` for each piece of the reply as it arrives.
 * Never throws: a failure to reach the server is reported as an error event.
 */
export async function askTutor(turns: TutorTurn[], context: ViewContext, onEvent: (event: TutorEvent) => void, signal?: AbortSignal) {
  let response: Response
  try {
    response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: turns, context }),
      signal,
    })
  } catch {
    if (!signal?.aborted) onEvent({ type: 'error', message: 'Could not reach the tutor. It needs the local server: start the atlas with "npm run dev".' })
    return
  }
  if (!response.ok || !response.body) {
    const problem = (await response.json().catch(() => undefined)) as { error?: string } | undefined
    onEvent({
      type: 'error',
      message: problem?.error ?? 'The tutor is not available here. It needs the local server: start the atlas with "npm run dev".',
    })
    return
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffered = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffered += value
      const lines = buffered.split('\n')
      buffered = lines.pop() ?? ''
      for (const line of lines) if (line.trim()) onEvent(JSON.parse(line) as TutorEvent)
    }
  } catch {
    if (!signal?.aborted) onEvent({ type: 'error', message: 'The answer was cut off. Ask again.' })
  }
}

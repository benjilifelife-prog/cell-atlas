import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import { loadEnv, type Plugin } from 'vite'
import { buildTutorPrompt, questionWithContext, type ViewContext } from './tutorPrompt.ts'

// The tutor's only server-side piece: one route on the local dev (and preview) server.
// It exists so that the API key stays on this machine and never reaches the browser.
// The built site in /dist has no such route; the tutor works only while this server runs.

const ROUTE = '/api/ask'
const DEFAULT_MODEL = 'claude-opus-5-5'
const MAX_QUESTION = 4000
const MAX_TURNS = 40
const MAX_BODY = 200_000

interface Turn {
  role: 'user' | 'assistant'
  content: string
}

/** Events sent to the browser, one JSON object per line. */
type TutorEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; model: string; cached: number; input: number; output: number }
  | { type: 'declined' }
  | { type: 'error'; message: string }

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    request.setEncoding('utf8')
    request.on('data', (chunk: string) => {
      body += chunk
      if (body.length > MAX_BODY) reject(new Error('Request too large'))
    })
    request.on('end', () => resolve(body))
    request.on('error', reject)
  })
}

/** Checks what the browser sent and returns it in the shape the model expects. */
function parseRequest(body: string): { turns: Turn[]; context: ViewContext } | string {
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return 'The request was not valid JSON.'
  }
  const { messages, context } = (parsed ?? {}) as { messages?: unknown; context?: unknown }
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_TURNS) return 'Send between 1 and 40 messages.'
  const turns: Turn[] = []
  for (const [i, message] of messages.entries()) {
    const { role, content } = (message ?? {}) as { role?: unknown; content?: unknown }
    // A conversation alternates, starting and ending with the student.
    const expected = i % 2 === 0 ? 'user' : 'assistant'
    if (role !== expected) return 'Messages must alternate between user and assistant, starting with user.'
    if (typeof content !== 'string' || content.trim() === '' || content.length > MAX_QUESTION * 4) return 'Each message needs text of a reasonable length.'
    turns.push({ role: expected, content })
  }
  if (turns.length % 2 === 0) return 'The last message must be the question.'
  if (turns.at(-1)!.content.length > MAX_QUESTION) return `Questions are limited to ${MAX_QUESTION} characters.`
  return { turns, context: (context && typeof context === 'object' ? context : {}) as ViewContext }
}

/** What to tell the student when the request to the model fails. */
function explain(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) {
    return 'The API key was rejected. Check ANTHROPIC_API_KEY in .env.local, then restart the dev server.'
  }
  if (error instanceof Anthropic.PermissionDeniedError) return 'This API key is not allowed to use the tutor\'s model.'
  if (error instanceof Anthropic.NotFoundError) return 'The model named in ATLAS_TUTOR_MODEL was not found.'
  if (error instanceof Anthropic.RateLimitError) return 'The API is rate-limiting this key. Wait a moment and ask again.'
  if (error instanceof Anthropic.BadRequestError) return `The API rejected the request: ${error.message}`
  if (error instanceof Anthropic.APIConnectionError) return 'Could not reach the Anthropic API. Check the internet connection.'
  if (error instanceof Anthropic.APIError) return `The API returned an error (${error.status ?? 'no status'}). Try again shortly.`
  // The SDK raises a plain error when it finds no credentials at all.
  return 'No API key found. Copy .env.example to .env.local, put your key in it, and restart the dev server.'
}

/**
 * Adds POST /api/ask (ask the tutor; the answer streams back) and GET /api/ask (is a key
 * configured) to Vite's dev and preview servers.
 */
export function askPlugin(): Plugin {
  let dataDir = ''
  let apiKey: string | undefined
  let model = DEFAULT_MODEL
  let client: Anthropic | undefined

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    const json = (status: number, body: unknown) => {
      response.statusCode = status
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify(body))
    }

    if (request.method === 'GET') return json(200, { keyFound: Boolean(apiKey), model })
    if (request.method !== 'POST') return json(405, { error: 'Use POST.' })
    // Only this app's own pages may ask: another site open in the browser must not be
    // able to spend the key. A JSON content type cannot be sent cross-site without
    // permission this server never gives, and the origin check covers the rest.
    const origin = request.headers.origin
    if (!request.headers['content-type']?.startsWith('application/json') || (origin && new URL(origin).host !== request.headers.host)) {
      return json(403, { error: 'Requests must come from the atlas itself.' })
    }

    let parsed: ReturnType<typeof parseRequest>
    try {
      parsed = parseRequest(await readBody(request))
    } catch {
      return json(413, { error: 'Request too large.' })
    }
    if (typeof parsed === 'string') return json(400, { error: parsed })
    const { turns, context } = parsed

    response.statusCode = 200
    response.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
    response.setHeader('Cache-Control', 'no-store')
    const send = (event: TutorEvent) => response.write(`${JSON.stringify(event)}\n`)

    try {
      // With no key in .env.local the SDK falls back to the environment and to `ant auth login`.
      client ??= apiKey ? new Anthropic({ apiKey }) : new Anthropic()
      const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((turn, i) =>
        i === turns.length - 1 ? { role: 'user', content: questionWithContext(turn.content, context) } : turn,
      )
      const stream = client.beta.messages.stream({
        model,
        max_tokens: 16000,
        // The instructions and the whole atlas are the same for every question, so they are
        // cached: after the first question of a session they are billed at a tenth of the price.
        system: [{ type: 'text', text: buildTutorPrompt(dataDir), cache_control: { type: 'ephemeral' } }],
        messages,
        output_config: { effort: 'medium' },
        // If a safety classifier declines a question (toxins and pathogens are near this
        // subject), let the API retry it on the model it recommends before giving up.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      })
      request.on('close', () => stream.abort())
      stream.on('text', (text) => send({ type: 'text', text }))
      const final = await stream.finalMessage()
      if (final.stop_reason === 'refusal') {
        send({ type: 'declined' })
      } else {
        send({
          type: 'done',
          model: final.model,
          cached: final.usage.cache_read_input_tokens ?? 0,
          input: final.usage.input_tokens + (final.usage.cache_creation_input_tokens ?? 0),
          output: final.usage.output_tokens,
        })
      }
    } catch (error) {
      if (!(error instanceof Anthropic.APIUserAbortError)) send({ type: 'error', message: explain(error) })
    }
    response.end()
  }

  const mount = (middlewares: { use: (route: string, handler: (request: IncomingMessage, response: ServerResponse) => void) => void }) =>
    middlewares.use(ROUTE, (request, response) => void handle(request, response))

  return {
    name: 'cell-atlas-tutor',
    configResolved(config) {
      dataDir = path.join(config.root, 'data')
      // Reads .env and .env.local without exposing anything to the browser bundle.
      const env = loadEnv(config.mode, config.root, ['ANTHROPIC_', 'ATLAS_'])
      apiKey = env.ANTHROPIC_API_KEY || undefined
      model = env.ATLAS_TUTOR_MODEL || DEFAULT_MODEL
    },
    // Block bodies on purpose: Vite would call anything these hooks returned.
    configureServer(server) {
      mount(server.middlewares)
    },
    configurePreviewServer(server) {
      mount(server.middlewares)
    },
  }
}

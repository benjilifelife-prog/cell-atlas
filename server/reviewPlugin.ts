import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import { fromAtlasItself, readBody } from './guard.ts'
import { REVIEW_FILES, type ReviewKind, setVerified } from './reviewEdit.ts'

// The review screen's one server-side piece: POST /api/review sets the "verified" flag of
// one entry in the data files, which a page in the browser cannot do by itself. It can
// change nothing else, and exists only on the local dev server.

const ROUTE = '/api/review'
const KINDS: ReviewKind[] = ['reaction', 'perturbation', 'journey', 'structure', 'em', 'lecture']

export function reviewPlugin(): Plugin {
  let dataDir = ''
  // Files this route has just written. The page already shows the new state, so the dev
  // server need not reload it for these changes.
  const justWritten = new Map<string, number>()

  /** The files that may hold an entry of this kind. */
  const candidates = (kind: ReviewKind): string[] =>
    kind === 'reaction'
      ? readdirSync(path.join(dataDir, 'reactions'))
          .filter((file) => file.endsWith('.json'))
          .map((file) => path.join(dataDir, 'reactions', file))
      : [path.join(dataDir, REVIEW_FILES[kind])]

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    const json = (status: number, body: unknown) => {
      response.statusCode = status
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify(body))
    }
    if (request.method !== 'POST') return json(405, { error: 'Use POST.' })
    if (!fromAtlasItself(request)) return json(403, { error: 'Requests must come from the atlas itself.' })

    let kind: unknown, id: unknown, verified: unknown
    try {
      ;({ kind, id, verified } = JSON.parse(await readBody(request, 2000)) as Record<string, unknown>)
    } catch {
      return json(400, { error: 'The request was not valid JSON.' })
    }
    if (!KINDS.includes(kind as ReviewKind) || typeof verified !== 'boolean' || (kind !== 'em' && (typeof id !== 'string' || !/^[\w-]{1,80}$/.test(id)))) {
      return json(400, { error: 'Send a kind, an id and whether it is verified.' })
    }

    try {
      for (const file of candidates(kind as ReviewKind)) {
        const edited = setVerified(readFileSync(file, 'utf8'), kind === 'em' ? null : (id as string), verified)
        if (edited === undefined) continue
        justWritten.set(file, Date.now())
        writeFileSync(file, edited)
        return json(200, { file: path.relative(path.dirname(dataDir), file), verified })
      }
      return json(404, { error: `No ${kind as string} called "${id as string}" in the data files.` })
    } catch (error) {
      return json(500, { error: error instanceof Error ? error.message : 'The data file could not be changed.' })
    }
  }

  return {
    name: 'cell-atlas-review',
    configResolved(config) {
      dataDir = path.join(config.root, 'data')
    },
    configureServer(server) {
      server.middlewares.use(ROUTE, (request, response) => void handle(request, response))
    },
    handleHotUpdate({ file }) {
      const written = justWritten.get(file)
      if (written !== undefined && Date.now() - written < 3000) {
        justWritten.delete(file)
        return []
      }
    },
  }
}

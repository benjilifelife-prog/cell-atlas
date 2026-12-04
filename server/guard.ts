import type { IncomingMessage } from 'node:http'

/**
 * True if a request came from the atlas's own pages. The local routes spend an API key or
 * write to the data files, so another site open in the same browser must not be able to
 * call them. A JSON content type cannot be sent cross-site without permission this server
 * never gives, and the origin check covers the rest.
 */
export function fromAtlasItself(request: IncomingMessage): boolean {
  const origin = request.headers.origin
  if (!request.headers['content-type']?.startsWith('application/json')) return false
  return !origin || new URL(origin).host === request.headers.host
}

/** The body of a request as text, refusing anything unreasonably large. */
export function readBody(request: IncomingMessage, limit = 200_000): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    request.setEncoding('utf8')
    request.on('data', (chunk: string) => {
      body += chunk
      if (body.length > limit) reject(new Error('Request too large'))
    })
    request.on('end', () => resolve(body))
    request.on('error', reject)
  })
}

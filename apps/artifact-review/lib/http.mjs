import { createHmac, createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { publicationIdPattern, ReviewError, isReviewError } from './publications.mjs'

const jsonLimit = 2 * 1024 * 1024
const visitorCookie = 'uxbp_review_visitor'
export const privacyHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
}

function json(data, status = 200, extraHeaders = {}) {
  return Response.json(data, { status, headers: { ...privacyHeaders, ...extraHeaders } })
}

function secureEqual(first, second) {
  const bytes = value => createHash('sha256').update(value).digest()
  return timingSafeEqual(bytes(first), bytes(second))
}

export function publisher(request, settings) {
  const authorization = request.headers.get('authorization') ?? ''
  if (!secureEqual(authorization, 'Bearer ' + settings.publishKey)) {
    throw new ReviewError(401, 'PUBLISHER_REQUIRED')
  }
}

export async function readJson(request, limit = jsonLimit) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) {
    throw new ReviewError(415, 'JSON_REQUIRED')
  }
  if (Number(request.headers.get('content-length')) > limit) {
    throw new ReviewError(413, 'REQUEST_TOO_LARGE')
  }
  if (!request.body) throw new ReviewError(400, 'INVALID_JSON')
  const reader = request.body.getReader()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.byteLength
      if (size > limit) {
        void reader.cancel().catch(() => {})
        throw new ReviewError(413, 'REQUEST_TOO_LARGE')
      }
      chunks.push(chunk.value)
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
  } catch (error) {
    if (isReviewError(error)) throw error
    throw new ReviewError(400, 'INVALID_JSON')
  } finally {
    reader.releaseLock()
  }
}

function guest(request, settings) {
  const signed = request.headers.get('cookie')?.split(';')
    .map(part => part.trim()).find(part => part.startsWith(visitorCookie + '='))
    ?.slice(visitorCookie.length + 1)
  const signature = id => createHmac('sha256', settings.guestKey).update(id).digest('base64url')
  const [previous, proof] = signed?.split('.') ?? []
  if (previous && proof && publicationIdPattern.test(previous) && secureEqual(proof, signature(previous))) {
    return { id: 'visitor-' + previous }
  }
  const id = randomUUID()
  const cookie = visitorCookie + '=' + id + '.' + signature(id) + '; HttpOnly; SameSite=Lax; Path=/' +
    (settings.secure ? '; Secure' : '')
  return { id: 'visitor-' + id, headers: { 'Set-Cookie': cookie } }
}

export function createReviewHandlers(getRuntime) {
  async function handle(callback) {
    try {
      return await callback(getRuntime())
    } catch (error) {
      if (isReviewError(error)) return json({ error: error.code }, error.status)
      return json({ error: 'REVIEW_UNAVAILABLE' }, 503)
    }
  }

  return {
    publish: request => handle(async ({ service, settings }) => {
      publisher(request, settings)
      const result = await service.publish(await readJson(request))
      return json(result.share, result.status)
    }),
    list: request => handle(({ service, settings }) => {
      publisher(request, settings)
      return json(service.list())
    }),
    revoke: (request, id) => handle(async ({ service, settings }) => {
      publisher(request, settings)
      return json(await service.revoke(id))
    }),
    authorize: (request, token) => handle(async ({ service, settings }) => {
      if (request.headers.get('origin') !== settings.origin) throw new ReviewError(403, 'WRONG_ORIGIN')
      const payload = await readJson(request, 1024)
      if (!payload || Object.keys(payload).length !== 1 || typeof payload.room !== 'string') {
        throw new ReviewError(400, 'INVALID_ROOM_REQUEST')
      }
      const visitor = guest(request, settings)
      const credentials = await service.authorize(token, payload.room, visitor.id)
      return json(credentials, 200, visitor.headers)
    }),
  }
}

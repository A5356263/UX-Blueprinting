import { createHmac, createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { publicationIdPattern, ReviewError, isReviewError } from './publications.mjs'
import { assertReviewHtml, previewContentPolicy, reviewLimits, validReviewTitle } from './task-contract.mjs'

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

async function readBody(request, limit, invalid) {
  if (Number(request.headers.get('content-length')) > limit) {
    throw new ReviewError(413, 'REQUEST_TOO_LARGE')
  }
  if (!request.body) throw new ReviewError(400, invalid)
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
    return Buffer.concat(chunks, size)
  } catch (error) {
    if (isReviewError(error)) throw error
    throw new ReviewError(400, invalid)
  } finally {
    reader.releaseLock()
  }
}

export async function readJson(request, limit = jsonLimit) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) {
    throw new ReviewError(415, 'JSON_REQUIRED')
  }
  const bytes = await readBody(request, limit, 'INVALID_JSON')
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    throw new ReviewError(400, 'INVALID_JSON')
  }
}

async function readTaskPublication(request) {
  const type = request.headers.get('content-type') ?? ''
  if (!/^multipart\/form-data\s*;/i.test(type)) throw new ReviewError(415, 'MULTIPART_REQUIRED')
  const bytes = await readBody(request, reviewLimits.requestBytes, 'INVALID_PUBLICATION')
  const invalid = () => new ReviewError(400, 'INVALID_PUBLICATION')
  const oversized = () => new ReviewError(413, 'PUBLICATION_TOO_LARGE')
  let form, manifest
  try {
    form = await new Response(bytes, { headers: { 'Content-Type': type } }).formData()
    const raw = form.get('manifest')
    if (typeof raw !== 'string' || raw.length > 64_000) throw invalid()
    manifest = JSON.parse(raw)
  } catch {
    throw invalid()
  }
  const hex = /^[0-9a-f]{64}$/
  if (!manifest || Object.keys(manifest).sort().join(',') !== 'items,title,versionKey' ||
      !validReviewTitle(manifest.title) || typeof manifest.versionKey !== 'string' || !hex.test(manifest.versionKey) ||
      !Array.isArray(manifest.items) || !manifest.items.length) throw invalid()
  if (manifest.items.length > reviewLimits.itemCount) throw oversized()
  const names = [...form.keys()]
  if (names.length !== manifest.items.length + 1 || new Set(names).size !== names.length) throw invalid()
  let total = 0
  const items = []
  for (const [index, item] of manifest.items.entries()) {
    const part = form.get('content-' + index)
    if (!item || Object.keys(item).sort().join(',') !== 'format,sha256,size,title' ||
        !validReviewTitle(item.title) || !['markdown', 'html'].includes(item.format) ||
        typeof item.sha256 !== 'string' || !hex.test(item.sha256) ||
        !Number.isSafeInteger(item.size) || item.size < 1 || !(part instanceof File) || part.size !== item.size) {
      throw invalid()
    }
    total += item.size
    if (item.size > (item.format === 'html' ? reviewLimits.htmlBytes : reviewLimits.textBytes) ||
        total > reviewLimits.taskBytes) throw oversized()
    const content = Buffer.from(await part.arrayBuffer())
    if (createHash('sha256').update(content).digest('hex') !== item.sha256) throw invalid()
    try {
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content)
      if (!text.trim()) throw invalid()
      if (item.format === 'html') assertReviewHtml(text)
    } catch {
      throw invalid()
    }
    items.push({ ...item, bytes: content })
  }
  return { ...manifest, items }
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
    publishTask: request => handle(async ({ service, settings }) => {
      publisher(request, settings)
      const result = await service.publishTask(await readTaskPublication(request))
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
    content: (request, token, id) => handle(({ service }) => {
      const metadataOnly = request.method === 'HEAD'
      const item = service.readContent(token, id, metadataOnly)
      const html = item.format === 'html'
      if (html && request.headers.get('sec-fetch-dest') === 'document') {
        throw new ReviewError(404, 'REVIEW_NOT_FOUND')
      }
      return new Response(metadataOnly ? null : item.content, { headers: {
        ...privacyHeaders,
        'Content-Type': html ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8',
        'Cross-Origin-Resource-Policy': 'same-origin',
        ...(html && { 'Content-Security-Policy': previewContentPolicy + "; sandbox allow-scripts; frame-ancestors 'self'" }),
      } })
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

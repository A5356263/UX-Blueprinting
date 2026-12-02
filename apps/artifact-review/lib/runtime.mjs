import { mkdirSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'
import { Liveblocks } from '@liveblocks/node'
import { createReviewService, openPublications, ReviewError } from './publications.mjs'

const runtimeKey = Symbol.for('dsh.artifact-review.runtime.v0')

function loadEnvironment(env) {
  const { REVIEW_PUBLIC_BASE_URL, REVIEW_PUBLISH_KEY, REVIEW_GUEST_SIGNING_KEY,
    REVIEW_DB_PATH, LIVEBLOCKS_SECRET_KEY } = env
  const origin = new URL(REVIEW_PUBLIC_BASE_URL)
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
  if ((!loopback && origin.protocol !== 'https:') || !['http:', 'https:'].includes(origin.protocol) ||
    origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash ||
    !REVIEW_PUBLISH_KEY || !REVIEW_GUEST_SIGNING_KEY || !LIVEBLOCKS_SECRET_KEY ||
    !REVIEW_DB_PATH || !isAbsolute(REVIEW_DB_PATH)) {
    throw new Error('Invalid review service configuration')
  }
  return { origin: origin.origin, secure: origin.protocol === 'https:', publishKey: REVIEW_PUBLISH_KEY,
    guestKey: REVIEW_GUEST_SIGNING_KEY, dbPath: REVIEW_DB_PATH, secret: LIVEBLOCKS_SECRET_KEY }
}

function liveRooms(secret) {
  const client = new Liveblocks({ secret })
  async function find(id) {
    try {
      return await client.getRoom(id, { signal: AbortSignal.timeout(4_000) })
    } catch (error) {
      if (error?.status === 404) return null
      throw error
    }
  }
  return {
    find,
    async ensure(id, options) {
      const current = await find(id)
      if (current) return current
      try {
        return await client.createRoom(id, options, { signal: AbortSignal.timeout(4_000) })
      } catch (error) {
        if (error?.status === 409) {
          const existing = await find(id)
          if (existing) return existing
        }
        throw error
      }
    },
    async removeGroup(id, group) {
      try {
        return await client.updateRoom(id, { groupsAccesses: { [group]: null } }, { signal: AbortSignal.timeout(4_000) })
      } catch (error) {
        if (error?.status === 404) return null
        throw error
      }
    },
    async identify(userId, group) {
      const result = await client.identifyUser({ userId, groupIds: [group] })
      if (result.status !== 200) throw new Error('Unexpected provider response')
      return JSON.parse(result.body)
    },
  }
}

export function runtime() {
  if (globalThis[runtimeKey]) return globalThis[runtimeKey]
  try {
    const settings = loadEnvironment(process.env)
    mkdirSync(dirname(settings.dbPath), { recursive: true })
    const store = openPublications(settings.dbPath)
    const service = createReviewService(store, liveRooms(settings.secret), settings.origin)
    globalThis[runtimeKey] = { settings, service }
    return globalThis[runtimeKey]
  } catch {
    throw new ReviewError(503, 'REVIEW_NOT_CONFIGURED')
  }
}

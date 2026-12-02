import { createHmac } from 'node:crypto'

const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const linkPattern = /^\/r\/[A-Za-z0-9_-]{43}$/
const states = new Set(['pending', 'active', 'revoking', 'revoked'])
const endpoint = '/api/publisher/shares'

export function sharingError(status, code, message) {
  return Object.assign(new Error(message), { status, code })
}

export function createArtifactSharing(env = process.env, send = globalThis.fetch) {
  const key = env.UXBP_REVIEW_PUBLISH_KEY
  const idempotencySecret = env.UXBP_REVIEW_IDEMPOTENCY_SECRET
  let origin
  try {
    const base = new URL(env.UXBP_REVIEW_BASE_URL)
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
    if ((base.protocol === 'https:' || (loopback && base.protocol === 'http:')) &&
      base.pathname === '/' && !base.search && !base.hash && !base.username && !base.password) {
      origin = base.origin
    }
  } catch {}
  const enabled = Boolean(origin && key && idempotencySecret)

  const unavailable = () => sharingError(503, 'REVIEW_UNAVAILABLE', '暂时无法确认评审服务结果，请先检查「已发布」')

  function share(record) {
    if (!record || typeof record.id !== 'string' || !idPattern.test(record.id) || !states.has(record.state) ||
      typeof record.title !== 'string' || typeof record.createdAt !== 'string') throw unavailable()

    let url = null
    if (record.state === 'active') {
      try {
        const parsed = new URL(record.url)
        if (parsed.origin !== origin || !linkPattern.test(parsed.pathname) || parsed.username || parsed.password ||
          parsed.search || parsed.hash) throw unavailable()
        url = parsed.href
      } catch {
        throw unavailable()
      }
    }
    return {
      id: record.id, title: record.title, state: record.state, url,
      createdAt: record.createdAt, publishedAt: record.publishedAt ?? null, revokedAt: record.revokedAt ?? null,
    }
  }

  async function request(path, method, body) {
    if (!enabled) throw sharingError(503, 'REVIEW_NOT_CONFIGURED', '尚未配置共享评审服务')
    let response
    let result
    try {
      response = await send(new URL(endpoint + path, origin), {
        method,
        body: body && JSON.stringify(body),
        headers: { Authorization: 'Bearer ' + key, ...(body && { 'Content-Type': 'application/json' }) },
        signal: AbortSignal.timeout(12_000),
        redirect: 'error',
        cache: 'no-store',
      })
      result = await response.json()
    } catch {
      throw unavailable()
    }
    if (response.ok) return result
    if (response.status === 409 && result?.error === 'SHARE_REVOKED') {
      throw sharingError(409, 'SHARE_REVOKED', '这个版本已撤回，请在更新规格后发布新版')
    }
    if (response.status === 409) throw sharingError(409, 'VERSION_MISMATCH', '发布版本冲突，请核对原规格')
    if (response.status === 401) throw sharingError(503, 'REVIEW_AUTH_FAILED', '共享评审服务凭据无效')
    if (response.status === 404) throw sharingError(404, 'SHARE_NOT_FOUND', '找不到这条发布记录')
    throw unavailable()
  }

  return {
    enabled,
    async publish({ workspaceId, taskId, artifactKey, expectedSha256, title, markdown }) {
      if (!enabled) throw sharingError(503, 'REVIEW_NOT_CONFIGURED', '尚未配置共享评审服务')
      const versionKey = createHmac('sha256', idempotencySecret)
        .update(JSON.stringify([workspaceId, taskId, artifactKey, expectedSha256])).digest('hex')
      const record = share(await request('', 'POST', { title, markdown, versionKey }))
      if (record.state !== 'active') throw unavailable()
      return record
    },
    async list() {
      const result = await request('', 'GET')
      if (!Array.isArray(result?.shares)) throw unavailable()
      return result.shares.map(share)
    },
    async revoke(id) {
      if (typeof id !== 'string' || !idPattern.test(id)) {
        throw sharingError(400, 'INVALID_SHARE', '无效的发布记录')
      }
      const record = share(await request('/' + id + '/revoke', 'POST'))
      if (record.id !== id || record.state !== 'revoked') throw unavailable()
      return record
    },
  }
}

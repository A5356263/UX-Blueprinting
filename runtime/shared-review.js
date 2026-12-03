const defaultTimeout = 12_000

function normalizeBase(value) {
  return String(value ?? '').trim().replace(/\/+$/, '')
}

function whoami() {
  const value = String(process.env.USERNAME ?? process.env.USER ?? 'dsh-user').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 80)
  return value || 'dsh-user'
}

export class SharedReviewError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function createSharedReview(env = process.env) {
  const baseUrl = normalizeBase(env.UXBP_SHARED_REVIEW_BASE_URL)
  const accessCode = String(env.UXBP_SHARED_REVIEW_CODE ?? '').trim()
  const enabled = Boolean(baseUrl && accessCode)

  async function request(path, options = {}) {
    if (!enabled) throw new SharedReviewError(503, 'SHARED_REVIEW_NOT_CONFIGURED', '尚未配置共享评审服务')
    let response
    try {
      response = await fetch(baseUrl + path, {
        ...options,
        headers: {
          'X-Review-Code': accessCode,
          'Content-Type': 'application/json',
          ...(options.headers ?? {}),
        },
        signal: AbortSignal.timeout(defaultTimeout),
      })
    } catch {
      throw new SharedReviewError(503, 'SHARED_REVIEW_UNAVAILABLE', '无法连接共享评审服务')
    }
    const text = await response.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch {}
    if (!response.ok) {
      throw new SharedReviewError(response.status, data?.error ?? 'SHARED_REVIEW_FAILED', data?.message ?? '共享评审服务请求失败')
    }
    return data
  }

  return {
    enabled,
    baseUrl,
    async list() {
      const data = await request('/reviews', { method: 'GET' })
      return data?.reviews ?? []
    },
    async detail(reviewId) {
      return request('/reviews/' + encodeURIComponent(reviewId), { method: 'GET' })
    },
    async publishTask({ taskId, title, items }) {
      return request('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          taskId,
          title,
          createdBy: whoami(),
          items: items.map((item, index) => ({
            artifactKey: item.key,
            title: item.title,
            format: item.format,
            content: Buffer.isBuffer(item.bytes) ? item.bytes.toString('utf8') : String(item.content ?? ''),
            order: index,
          })),
        }),
      })
    },
    async revoke(reviewId) {
      return request('/reviews/' + encodeURIComponent(reviewId) + '/revoke', { method: 'POST', body: '{}' })
    },
    async comments(reviewId) {
      const data = await request('/reviews/' + encodeURIComponent(reviewId) + '/comments', { method: 'GET' })
      return data?.threads ?? []
    },
    async comment(reviewId, { body, threadId }) {
      return request('/reviews/' + encodeURIComponent(reviewId) + '/comments', {
        method: 'POST',
        body: JSON.stringify({ userId: whoami(), body, ...(threadId ? { threadId } : {}) }),
      })
    },
  }
}

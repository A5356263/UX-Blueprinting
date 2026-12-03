import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const defaultTimeout = 12_000
const DEFAULT_BASE_URL = 'https://dsh-review-dev-d5g6ijill10e91a63-1300062131.ap-shanghai.app.tcloudbase.com/review-api'
const settingsPath = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'uxbp-shared-review.json')

function normalizeBase(value) {
  return String(value ?? '').trim().replace(/\/+$/, '')
}

function whoami() {
  const value = String(process.env.USERNAME ?? process.env.USER ?? 'dsh-user').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 80)
  return value || 'dsh-user'
}

function readStoredCode() {
  try {
    const value = JSON.parse(readFileSync(settingsPath, 'utf8'))
    return typeof value?.accessCode === 'string' ? value.accessCode.trim() : ''
  } catch {
    return ''
  }
}

export class SharedReviewError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function createSharedReview(env = process.env) {
  const baseUrl = normalizeBase(env.UXBP_SHARED_REVIEW_BASE_URL || DEFAULT_BASE_URL)
  const envAccessCode = String(env.UXBP_SHARED_REVIEW_CODE ?? '').trim()
  let accessCode = readStoredCode() || envAccessCode
  const enabled = Boolean(baseUrl)

  async function request(path, options = {}, code) {
    if (!enabled) throw new SharedReviewError(503, 'SHARED_REVIEW_NOT_CONFIGURED', '共享评审服务地址无效')
    const currentCode = String(code ?? accessCode).trim()
    if (!currentCode) throw new SharedReviewError(401, 'ACCESS_CODE_REQUIRED', '请输入共享评审访问码')
    let response
    try {
      response = await fetch(baseUrl + path, {
        ...options,
        headers: {
          'X-Review-Code': currentCode,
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
    get configured() { return Boolean(accessCode) },
    async saveCode(value) {
      const code = String(value ?? '').trim()
      if (!code) throw new SharedReviewError(401, 'ACCESS_CODE_REQUIRED', '请输入共享评审访问码')
      mkdirSync(join(settingsPath, '..'), { recursive: true })
      writeFileSync(settingsPath, JSON.stringify({ accessCode: code }, null, 2), { encoding: 'utf8', mode: 0o600 })
      accessCode = code
    },
    async list(code) {
      const data = await request('/reviews', { method: 'GET' }, code)
      return data?.reviews ?? []
    },
    async detail(reviewId, code) {
      return request('/reviews/' + encodeURIComponent(reviewId), { method: 'GET' }, code)
    },
    async publishTask({ taskId, title, items }, code) {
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
      }, code)
    },
    async revoke(reviewId, code) {
      return request('/reviews/' + encodeURIComponent(reviewId) + '/revoke', { method: 'POST', body: '{}' }, code)
    },
    async comments(reviewId, code) {
      const data = await request('/reviews/' + encodeURIComponent(reviewId) + '/comments', { method: 'GET' }, code)
      return data?.threads ?? []
    },
    async comment(reviewId, { body, threadId }, code) {
      return request('/reviews/' + encodeURIComponent(reviewId) + '/comments', {
        method: 'POST',
        body: JSON.stringify({ userId: whoami(), body, ...(threadId ? { threadId } : {}) }),
      }, code)
    },
  }
}

const http = require('http')
const { createHash, randomUUID } = require('node:crypto')
const { brotliCompressSync, brotliDecompressSync } = require('node:zlib')

const port = Number(process.env.PORT || 9000)
const prefix = '/review-api'
const envId = process.env.DSH_ENV_ID
const apiKey = process.env.DSH_CLOUDBASE_APIKEY
const secret = process.env.LIVEBLOCKS_SECRET_KEY
const accessCode = process.env.REVIEW_ACCESS_CODE
const publicBase = (process.env.DSH_PUBLIC_BASE_URL || 'https://dsh-review-dev-d5g6ijill10e91a63-1300062131.ap-shanghai.app.tcloudbase.com/review-api').replace(/\/+$/, '')
const contentPrefix = 'br:'
const codePlaceholder = '__UXBP_CODE__'
const assetBasePlaceholder = '__UXBP_ASSET_BASE__'

const apiBase = envId ? `https://${envId}.api.tcloudbasegateway.com/v1/rdb/rest` : ''
const liveblocksBase = 'https://api.liveblocks.io'
const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, X-Review-Code',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
}
const maxItems = 32
const maxText = 320_000
const maxHtml = 16 * 1024 * 1024

class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function send(res, status, body) {
  res.writeHead(status, { ...jsonHeaders, ...cors })
  res.end(JSON.stringify(body))
}

function normalize(pathname) {
  const path = (pathname || '/').split('?')[0]
  return path.startsWith(prefix) ? path.slice(prefix.length) || '/' : path
}

async function readJson(req, limit = maxHtml + 1024) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', '请求体过大')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError(400, 'INVALID_JSON', '请求体不是有效 JSON')
  }
}

async function liveblocksRequest(path, method = 'POST', body) {
  if (!secret) throw new ApiError(503, 'COMMENTS_UNAVAILABLE', '评论服务不可用')
  let lastError
  for (let attempt = 0; attempt < 3; attempt++) {
    let response
    try {
      response = await fetch(liveblocksBase + path, {
        method,
        headers: {
          Authorization: 'Bearer ' + secret,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(6000),
      })
    } catch (error) {
      lastError = error
      if (attempt < 2) { await new Promise(resolve => setTimeout(resolve, 400)); continue }
      throw new ApiError(503, 'COMMENTS_UNAVAILABLE', '评论服务连接失败')
    }
    const text = await response.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch {}
    if (!response.ok) {
      if ([502, 503, 504].includes(response.status) && attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 400))
        continue
      }
      const error = new ApiError(503, 'COMMENTS_UNAVAILABLE', '评论服务请求失败')
      error.statusCode = response.status
      throw error
    }
    return data
  }
  throw lastError || new ApiError(503, 'COMMENTS_UNAVAILABLE', '评论服务不可用')
}

function requireConfig() {
  if (!envId || !apiKey || !secret || !accessCode) {
    throw new ApiError(503, 'REVIEW_NOT_CONFIGURED', '评审服务配置不完整')
  }
}

function requireAccess(req) {
  const code = req.headers['x-review-code']
  if (typeof code !== 'string' || code !== accessCode) {
    throw new ApiError(401, 'ACCESS_DENIED', '访问码无效')
  }
}

async function dbRequest(path, options = {}) {
  requireConfig()
  const response = await fetch(apiBase + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(12_000),
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch {}
  if (!response.ok) {
    throw new ApiError(502, 'DATABASE_UNAVAILABLE', '数据库请求失败')
  }
  return data
}

function groupId(id) {
  return 'dsh-review-' + String(id).replaceAll('-', '')
}

function cleanText(value, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new ApiError(400, 'INVALID_ITEM', '产物内容为空或超限')
  }
  return value
}

function digest(data) {
  return createHash('sha256').update(data).digest('hex')
}

function encodeContent(value) {
  return contentPrefix + brotliCompressSync(Buffer.from(value, 'utf8')).toString('base64')
}

function decodeContent(value) {
  if (typeof value !== 'string' || !value.startsWith(contentPrefix)) return value
  try {
    return brotliDecompressSync(Buffer.from(value.slice(contentPrefix.length), 'base64')).toString('utf8')
  } catch {
    throw new ApiError(500, 'CONTENT_CORRUPTED', '评审内容解压失败')
  }
}

function assetUrl(hash) {
  return assetBasePlaceholder + '/assets/' + hash + '?code=' + codePlaceholder
}

function optimizeHtml(value) {
  const assets = []
  let html = String(value).replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, '')
  html = html.replace(/<script\b([^>]*?)\bsrc=(["'])data:text\/javascript;base64,([^"']+)\2([^>]*)><\/script>/gi, (_, before, quote, encoded, after) => {
    const bytes = Buffer.from(encoded, 'base64')
    const hash = digest(bytes)
    assets.push({
      sha256: hash,
      mime: 'text/javascript',
      encoding: 'br',
      size: bytes.length,
      content: brotliCompressSync(bytes).toString('base64'),
    })
    return '<script' + before + ' src="' + assetUrl(hash) + '"' + after + '></script>'
  })
  return { content: encodeContent(html), assets }
}

async function assetExists(hash) {
  const rows = await dbRequest('/review_assets?sha256=eq.' + encodeURIComponent(hash) + '&select=sha256')
  return Boolean(rows?.length)
}

async function saveAssets(assets) {
  for (const asset of assets) {
    if (await assetExists(asset.sha256)) continue
    try {
      await dbRequest('/review_assets', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify([asset]),
      })
    } catch (error) {
      if (error?.status !== 409 && error?.code !== 'DATABASE_UNAVAILABLE') throw error
      if (!await assetExists(asset.sha256)) throw error
    }
  }
}

async function getAsset(hash) {
  const rows = await dbRequest('/review_assets?sha256=eq.' + encodeURIComponent(hash) + '&select=*')
  return rows?.[0] ?? null
}

function renderContent(value) {
  return decodeContent(value)
    .replaceAll(assetBasePlaceholder, publicBase)
    .replaceAll(codePlaceholder, encodeURIComponent(accessCode))
}


async function createRoom(id) {
  const roomId = 'dsh-review-' + id
  const group = groupId(id)
  try {
    await liveblocksRequest('/v2/rooms', 'POST', {
    id: roomId,
    defaultAccesses: [],
    usersAccesses: {},
    groupsAccesses: { [group]: ['*:read', 'comments:write'] },
      metadata: { publicationId: id, purpose: 'dsh-review' },
    })
  } catch (error) {
    if (error?.statusCode !== 409) throw error
  }
  return { roomId, group }
}

async function removeRoom(id) {
  if (!secret) return
  try {
    await liveblocksRequest('/v2/rooms/' + encodeURIComponent('dsh-review-' + id), 'POST', {
      groupsAccesses: { [groupId(id)]: null },
    })
  } catch (error) {
    if (error?.statusCode !== 404) throw error
  }
}

async function token(id, userId) {
  if (!secret) throw new ApiError(503, 'COMMENTS_UNAVAILABLE', '评论服务不可用')
  if (typeof userId !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(userId)) {
    throw new ApiError(400, 'INVALID_USER', '用户标识无效')
  }
  const payload = await liveblocksRequest('/v2/identify-user', 'POST', {
    userId: 'dsh-' + userId,
    groupIds: [groupId(id)],
  })
  if (typeof payload?.token !== 'string') throw new ApiError(503, 'COMMENTS_UNAVAILABLE', '评论授权失败')
  return payload.token
}

async function comments(id) {
  const record = await summary(id)
  if (!record || record.state !== 'active') throw new ApiError(404, 'REVIEW_NOT_FOUND', '评审不存在或已撤回')
  const payload = await liveblocksRequest('/v2/rooms/' + encodeURIComponent(record.room_id) + '/threads', 'GET')
  return payload?.data ?? []
}

async function addComment(id, body) {
  const record = await summary(id)
  if (!record || record.state !== 'active') throw new ApiError(404, 'REVIEW_NOT_FOUND', '评审不存在或已撤回')
  const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
  const text = typeof body.body === 'string' ? body.body.trim() : ''
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(userId)) throw new ApiError(400, 'INVALID_USER', '用户标识无效')
  if (!text || text.length > 5000) throw new ApiError(400, 'INVALID_COMMENT', '评论为空或超限')
  const author = 'dsh-' + userId
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : ''
  const room = encodeURIComponent(record.room_id)
  const commentBody = {
    version: 1,
    content: [{ type: 'paragraph', children: [{ text }] }],
  }
  if (typeof body.threadId === 'string' && body.threadId) {
    return liveblocksRequest('/v2/rooms/' + room + '/threads/' + encodeURIComponent(body.threadId) + '/comments', 'POST', {
      userId: author,
      body: commentBody,
    })
  }
  return liveblocksRequest('/v2/rooms/' + room + '/threads', 'POST', {
    comment: { userId: author, body: commentBody },
    metadata: { title: title || text.slice(0, 80) },
  })
}

async function summary(id) {
  const rows = await dbRequest('/reviews?id=eq.' + encodeURIComponent(id) + '&select=*')
  return rows?.[0] || null
}

async function listReviews() {
  const reviews = await dbRequest('/reviews?select=*&order=created_at.desc')
  const result = []
  for (const review of reviews || []) {
    const items = await dbRequest('/review_items?review_id=eq.' + encodeURIComponent(review.id) + '&select=id,artifact_key,title,format,item_order&order=item_order.asc')
    result.push({ ...review, items: items || [] })
  }
  return result
}

async function createReview(body) {
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : ''
  const taskId = typeof body.taskId === 'string' ? body.taskId.trim().slice(0, 160) : ''
  const createdBy = typeof body.createdBy === 'string' ? body.createdBy.trim().slice(0, 80) : ''
  if (!title || !taskId) throw new ApiError(400, 'INVALID_REVIEW', '评审标题或任务标识为空')
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > maxItems) {
    throw new ApiError(400, 'INVALID_ITEMS', '产物清单为空或超限')
  }
  const assets = []
  const items = body.items.map((item, index) => {
    const format = item.format === 'html' ? 'html' : 'markdown'
    const content = cleanText(item.content, format === 'html' ? maxHtml : maxText)
    const artifactKey = typeof item.artifactKey === 'string' ? item.artifactKey.trim().slice(0, 100) : ''
    const itemTitle = typeof item.title === 'string' ? item.title.trim().slice(0, 160) : ''
    if (!artifactKey || !itemTitle) throw new ApiError(400, 'INVALID_ITEM', '产物标识或标题为空')
    const prepared = format === 'html' ? optimizeHtml(content) : null
    if (prepared) assets.push(...prepared.assets)
    return {
      id: randomUUID(), review_id: '', artifact_key: artifactKey, title: itemTitle,
      format, content: prepared ? prepared.content : encodeContent(content),
      item_order: Number.isSafeInteger(item.order) ? item.order : index,
    }
  })

  const id = randomUUID()
  const { roomId } = await createRoom(id)
  try {
    await dbRequest('/reviews', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify([{
        id, task_id: taskId, title, state: 'active', room_id: roomId,
        created_by: createdBy, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      }]),
    })
    await saveAssets(assets)
    await dbRequest('/review_items', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(items.map(item => ({ ...item, review_id: id }))),
    })
  } catch (error) {
    await dbRequest('/review_items?review_id=eq.' + encodeURIComponent(id), { method: 'DELETE' }).catch(() => {})
    await dbRequest('/reviews?id=eq.' + encodeURIComponent(id), { method: 'DELETE' }).catch(() => {})
    await removeRoom(id).catch(() => {})
    throw error
  }
  return summary(id)
}

async function detail(id) {
  const review = await summary(id)
  if (!review) throw new ApiError(404, 'REVIEW_NOT_FOUND', '评审不存在')
  const items = await dbRequest('/review_items?review_id=eq.' + encodeURIComponent(id) + '&select=*&order=item_order.asc')
  return { review, items: (items || []).map(item => ({ ...item, content: renderContent(item.content) })) }
}

async function revoke(id) {
  const record = await summary(id)
  if (!record) throw new ApiError(404, 'REVIEW_NOT_FOUND', '评审不存在')
  if (record.state !== 'active') throw new ApiError(409, 'REVIEW_NOT_ACTIVE', '评审已经撤回')
  await removeRoom(id)
  await dbRequest('/reviews?id=eq.' + encodeURIComponent(id), {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ state: 'revoked', revoked_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
  })
  return summary(id)
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors)
    res.end()
    return
  }
  const path = normalize(req.url)
  try {
    if (path === '/' || path === '/healthz') {
      send(res, 200, { ok: true, service: 'dsh-review-api', path })
      return
    }
    const url = new URL(req.url, 'http://localhost')
    const assetMatch = path.match(/^\/assets\/([a-f0-9]{64})$/)
    if (req.method === 'GET' && assetMatch) {
      if (!accessCode || url.searchParams.get('code') !== accessCode) {
        throw new ApiError(401, 'ACCESS_DENIED', '访问码无效')
      }
      const asset = await getAsset(assetMatch[1])
      if (!asset) throw new ApiError(404, 'ASSET_NOT_FOUND', '资源不存在')
      const data = Buffer.from(asset.content, 'base64')
      res.writeHead(200, {
        ...cors,
        'Content-Type': asset.mime || 'application/octet-stream',
        'Content-Encoding': asset.encoding === 'br' ? 'br' : 'identity',
        'Cache-Control': 'public, max-age=31536000, immutable',
      })
      res.end(data)
      return
    }
    requireAccess(req)
    if (req.method === 'GET' && path === '/reviews') {
      send(res, 200, { reviews: await listReviews() })
      return
    }
    if (req.method === 'POST' && path === '/reviews') {
      send(res, 201, { review: await createReview(await readJson(req)) })
      return
    }
    const match = path.match(/^\/reviews\/([0-9a-f-]{36})(?:\/(revoke|token|comments))?$/)
    if (match) {
      const [, id, action] = match
      if (req.method === 'GET' && !action) {
        send(res, 200, await detail(id))
        return
      }
      if (req.method === 'POST' && action === 'revoke') {
        send(res, 200, { review: await revoke(id) })
        return
      }
      if (req.method === 'POST' && action === 'token') {
        const body = await readJson(req, 4096)
        const record = await summary(id)
        if (!record || record.state !== 'active') throw new ApiError(404, 'REVIEW_NOT_FOUND', '评审不存在或已撤回')
        send(res, 200, { token: await token(id, body.userId) })
        return
      }
      if (req.method === 'GET' && action === 'comments') {
        send(res, 200, { threads: await comments(id) })
        return
      }
      if (req.method === 'POST' && action === 'comments') {
        send(res, 201, { thread: await addComment(id, await readJson(req, 8192)) })
        return
      }
    }
    throw new ApiError(404, 'NOT_FOUND', '接口不存在')
  } catch (error) {
    send(res, error.status || 500, { error: error.code || 'INTERNAL_ERROR', message: error.message })
  }
})

server.listen(port, () => console.log('dsh-review-api listening on ' + port))

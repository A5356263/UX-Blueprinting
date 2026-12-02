import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { createReviewHandlers } from '../lib/http.mjs'
import { createReviewService, openPublications } from '../lib/publications.mjs'

const origin = 'https://review.example.test'
const title = '页面生成规格：脱敏示例'

function input(index = 1, markdown = '占位正文') {
  return { title, markdown: '# ' + title + '\n\n' + markdown, versionKey: String(index).padStart(64, '0') }
}

function fakeProvider() {
  const data = new Map()
  const calls = { ensure: 0, create: 0, remove: 0, guests: [] }
  const failures = { createAfter: false, revoke: false }
  return {
    data, calls, failures,
    async ensure(id, options) {
      calls.ensure += 1
      if (!data.has(id)) {
        calls.create += 1
        data.set(id, { id, ...options })
      }
      if (failures.createAfter) throw new Error('response lost after create')
      return data.get(id)
    },
    async find(id) { return data.get(id) },
    async removeGroup(id, group) {
      calls.remove += 1
      if (failures.revoke) throw new Error('provider unavailable')
      const room = data.get(id)
      delete room.groupsAccesses[group]
      return room
    },
    async identify(id, group) {
      calls.guests.push({ id, group })
      return { token: 'test-only-guest-token' }
    },
  }
}

function fixture(t) {
  const store = openPublications(':memory:')
  t.after(() => store.close())
  const rooms = fakeProvider()
  const service = createReviewService(store, rooms, origin)
  return { rooms, service }
}

test('task snapshots publish atomically, expose separate sandboxed content and revoke all reads', async t => {
  const { rooms, service } = fixture(t)
  const handlers = createReviewHandlers(() => ({ service, settings: {
    origin, secure: true, publishKey: 'synthetic-publisher', guestKey: 'synthetic-guests',
  } }))
  const html = '<!doctype html><html><body><button>操作</button></body></html>'
  const publisher = { Authorization: 'Bearer synthetic-publisher' }
  const form = (variant = 'first', mutate = () => {}) => {
    const body = new FormData()
    const artifacts = [['页面规格', 'markdown', '# 版本 ' + variant], ['交互原型', 'html', html]]
    const items = artifacts.map(([title, format, value], index) => {
      const bytes = Buffer.from(value)
      body.append('content-' + index, new Blob([bytes]), 'artifact')
      return { title, format, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
    })
    body.append('manifest', JSON.stringify({ versionKey: 'b'.repeat(64), title: '脱敏任务', items }))
    mutate(body)
    return new Request(origin, { method: 'POST', headers: publisher, body })
  }

  assert.equal((await handlers.publishTask(form('first', body => body.delete('content-1')))).status, 400)
  assert.equal((await handlers.publishTask(form('first', body =>
    body.set('content-1', new Blob([html.replace('操作', '非法')]), 'artifact')))).status, 400)
  assert.equal(service.list().shares.length, 0)
  rooms.failures.createAfter = true
  assert.equal((await handlers.publishTask(form())).status, 503)
  assert.equal(service.list().shares[0].state, 'pending')
  assert.equal(service.list().shares[0].url, null)
  rooms.failures.createAfter = false
  const responses = await Promise.all([handlers.publishTask(form()), handlers.publishTask(form())])
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 201])
  const share = await responses[0].json()
  assert.equal(share.kind, 'task')
  assert.equal(rooms.calls.create, 1)
  assert.equal((await handlers.publishTask(form('changed'))).status, 409)

  const token = tokenFrom(share)
  const current = service.read(token)
  assert.deepEqual(current.items.map(item => item.format), ['markdown', 'html'])
  assert.ok(current.items.every(item => !('content' in item)))
  const id = current.items[1].id
  const endpoint = method => new Request(origin, { method })
  const head = await handlers.content(endpoint('HEAD'), token, id)
  assert.equal(await head.text(), '')
  const body = await handlers.content(endpoint('GET'), token, id)
  assert.equal(await body.text(), html)
  assert.match(body.headers.get('Content-Security-Policy'), /sandbox allow-scripts/)
  assert.match(body.headers.get('cache-control'), /no-store/)
  assert.equal((await handlers.content(new Request(origin, { headers: { 'sec-fetch-dest': 'document' } }), token, id)).status, 404)
  const other = (await service.publish(input())).share
  assert.equal((await handlers.content(endpoint('GET'), tokenFrom(other), id)).status, 404)
  assert.match(service.read(tokenFrom(other)).markdown, /占位正文/)
  assert.equal((await service.authorize(token, current.roomId, 'visitor-test')).token, 'test-only-guest-token')
  await service.revoke(share.id)
  assert.throws(() => service.read(token), { status: 404 })
  assert.equal((await handlers.content(endpoint('GET'), token, id)).status, 404)
  await assert.rejects(service.authorize(token, current.roomId, 'visitor-test'), { status: 404 })
})

const tokenFrom = share => new URL(share.url).pathname.split('/').at(-1)

test('an existing V0 database keeps its original URL, content and room during the task migration', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-review-migration-'))
  const file = join(directory, 'review.sqlite')
  t.after(() => { unlinkSync(file); rmdirSync(directory) })
  const db = new DatabaseSync(file)
  db.exec(`
    CREATE TABLE publications (
      id TEXT PRIMARY KEY, version_key TEXT UNIQUE NOT NULL, payload_hash TEXT NOT NULL, title TEXT NOT NULL,
      markdown TEXT NOT NULL, token TEXT UNIQUE NOT NULL, room_id TEXT UNIQUE NOT NULL,
      state TEXT NOT NULL, created_at TEXT NOT NULL, published_at TEXT, revoked_at TEXT
    )
  `)
  const token = 'c'.repeat(43)
  const date = '2026-01-01T00:00:00Z'
  db.prepare('INSERT INTO publications VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    '12345678-1234-4234-a234-123456789abc', input().versionKey, 'legacy-hash', title, input().markdown,
    token, 'existing-room', 'active', date, date, null)
  db.close()

  for (const run of [1, 2]) {
    const store = openPublications(file)
    try {
      const service = createReviewService(store, fakeProvider(), origin)
      assert.equal(service.list().shares.length, run)
      assert.ok(service.list().shares.some(item => item.url === origin + '/r/' + token))
      assert.deepEqual(service.read(token), { title, markdown: input().markdown, publishedAt: date, roomId: 'existing-room' })
      if (run === 1) {
        const bytes = Buffer.from('# 迁移后的任务')
        await service.publishTask({ title: '任务', versionKey: 'a'.repeat(64),
          items: [{ title: '页面规格', format: 'markdown', sha256: createHash('sha256').update(bytes).digest('hex'), bytes }] })
      }
    } finally {
      store.close()
    }
  }
})

test('parallel retries preserve one immutable snapshot and one private room, a newer version uses another room', async t => {
  const { service, rooms } = fixture(t)
  const results = await Promise.all([service.publish(input()), service.publish(input()), service.publish(input())])
  assert.deepEqual(results.map(item => item.status), [201, 200, 200])
  const original = results[0].share
  for (const { share } of results) assert.deepEqual(share, original)
  assert.equal(rooms.calls.create, 1)
  assert.deepEqual([...rooms.data.values()][0].defaultAccesses, [])
  assert.deepEqual(Object.values([...rooms.data.values()][0].groupsAccesses), [['*:read', 'comments:write']])
  assert.ok(Object.keys([...rooms.data.values()][0].groupsAccesses)[0].length <= 40)
  await assert.rejects(service.publish(input(1, '不同内容')), { status: 409, code: 'VERSION_MISMATCH' })
  const updated = (await service.publish(input(2, '新版内容'))).share
  assert.notEqual(updated.url, original.url)
  assert.match(service.read(tokenFrom(original)).markdown, /占位正文/)
  assert.match(service.read(tokenFrom(updated)).markdown, /新版内容/)
  assert.notEqual(service.read(tokenFrom(original)).roomId, service.read(tokenFrom(updated)).roomId)
  assert.equal(service.list().shares.length, 2)
  assert.ok(service.list().shares.every(share => !('markdown' in share) && !('roomId' in share)))
})

test('pending partial publish survives a database restart and finds the existing room', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'artifact-review-'))
  const path = join(folder, 'test.sqlite')
  let store = openPublications(path)
  t.after(() => {
    store?.close()
    for (const suffix of ['', '-wal', '-shm']) {
      try { unlinkSync(path + suffix) } catch (error) { if (error.code !== 'ENOENT') throw error }
    }
    rmdirSync(folder)
  })
  const rooms = fakeProvider()
  let service = createReviewService(store, rooms, origin)
  rooms.failures.createAfter = true
  await assert.rejects(service.publish(input()), { status: 503 })
  const stored = service.list().shares[0]
  assert.equal(stored.state, 'pending')
  assert.equal(stored.url, null)
  assert.throws(() => service.read(store.byId(stored.id).token), { status: 404 })
  store.close()
  store = null

  store = openPublications(path)
  service = createReviewService(store, rooms, origin)
  rooms.failures.createAfter = false
  const result = await service.publish(input())
  assert.equal(result.share.id, stored.id)
  assert.equal(result.share.state, 'active')
  assert.equal(rooms.calls.create, 1)
  assert.equal(rooms.calls.ensure, 2)
})

test('publishing fails closed on room ownership mismatch', async t => {
  const { service, rooms } = fixture(t)
  const ensure = rooms.ensure
  rooms.ensure = async (id, options) => {
    const record = await ensure(id, options)
    return { ...record, metadata: { publicationId: 'different-owner' } }
  }
  await assert.rejects(service.publish(input()), { status: 503, code: 'ROOM_CONFIGURATION_MISMATCH' })
  assert.equal(service.list().shares[0].url, null)
})

test('revocation denies new reads and tickets immediately, including while provider removal is failing', async t => {
  const { service, rooms } = fixture(t)
  const { share } = await service.publish(input())
  const token = tokenFrom(share)
  const publication = service.read(token)
  await assert.rejects(service.authorize(token, 'incorrect-room', 'visitor-one'), { status: 403 })
  await service.authorize(token, publication.roomId, 'visitor-one')
  rooms.failures.revoke = true
  await assert.rejects(service.revoke(share.id), { status: 503 })
  assert.equal(service.list().shares[0].state, 'revoking')
  assert.equal(service.list().shares[0].url, null)
  assert.throws(() => service.read(token), { status: 404 })
  await assert.rejects(service.authorize(token, publication.roomId, 'visitor-two'), { status: 404 })
  rooms.failures.revoke = false
  const revoked = await service.revoke(share.id)
  assert.equal(revoked.state, 'revoked')
  assert.deepEqual(rooms.data.get(publication.roomId).groupsAccesses, {})
  assert.deepEqual(await service.revoke(share.id), revoked)
  await assert.rejects(service.publish(input()), { status: 409, code: 'SHARE_REVOKED' })
  assert.equal(rooms.data.size, 1)
})

test('a pending publication can be revoked and cannot be enabled by a delayed retry', async t => {
  const { service, rooms } = fixture(t)
  rooms.failures.createAfter = true
  await assert.rejects(service.publish(input()), { status: 503 })
  const pending = service.list().shares[0]
  assert.equal((await service.revoke(pending.id)).state, 'revoked')
  await assert.rejects(service.publish(input()), { status: 409 })
  assert.deepEqual([...rooms.data.values()][0].groupsAccesses, {})
})

test('authorization checks the link again after waiting for the provider, so revocation wins the race', async t => {
  const { service, rooms } = fixture(t)
  const { share } = await service.publish(input())
  const token = tokenFrom(share)
  const roomId = service.read(token).roomId
  let finish
  rooms.identify = () => new Promise(resolve => { finish = resolve })
  const authorizing = service.authorize(token, roomId, 'visitor-racing')
  await service.revoke(share.id)
  finish({ token: 'test-only-guest-token' })
  await assert.rejects(authorizing, { status: 404 })
})

test('expected failures preserve their HTTP status across independently loaded Next route bundles', async () => {
  const { ReviewError: OtherBundleError } = await import('../lib/publications.mjs?route-bundle=publish')
  const handlers = createReviewHandlers(() => ({
    settings: { publishKey: 'test-only-publisher' },
    service: { list() { throw new OtherBundleError(404, 'REVIEW_NOT_FOUND') } },
  }))
  const outcome = await handlers.list(new Request(origin, { headers: { Authorization: 'Bearer test-only-publisher' } }))
  assert.equal(outcome.status, 404)
  assert.deepEqual(await outcome.json(), { error: 'REVIEW_NOT_FOUND' })
})

test('HTTP handlers protect publisher functions, bound payloads and sign pseudonymous per-browser sessions', async t => {
  const { service, rooms } = fixture(t)
  const handlers = createReviewHandlers(() => ({
    service, settings: { origin, secure: true, publishKey: 'test-only-publisher', guestKey: 'test-only-guests' },
  }))
  function request(body, extra = {}) {
    return new Request(origin, { method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...extra } })
  }
  const publisher = { Authorization: 'Bearer test-only-publisher' }
  assert.equal((await handlers.publish(request(input()))).status, 401)
  assert.equal((await handlers.list(request({}))).status, 401)
  assert.equal((await handlers.revoke(request({}), 'no-id')).status, 401)
  assert.equal((await handlers.publish(request({ ...input(), taskId: 'forbidden' }, publisher))).status, 400)
  assert.equal((await handlers.publish(request(input(1, 'x'.repeat(320_001)), publisher))).status, 413)
  assert.equal((await handlers.publish(request(input(1, 'x'.repeat(2 * 1024 * 1024)), publisher))).status, 413)
  assert.equal(service.list().shares.length, 0)
  const published = await handlers.publish(request(input(), publisher))
  assert.equal(published.status, 201)
  const token = tokenFrom(await published.json())
  const room = service.read(token).roomId
  assert.equal((await handlers.authorize(request({ room }, { Origin: 'https://elsewhere.test' }), token)).status, 403)
  assert.equal((await handlers.authorize(request({ room: 'wrong' }, { Origin: origin }), token)).status, 403)
  assert.equal((await handlers.authorize(request({ room }, { Origin: origin }), 'x'.repeat(43))).status, 404)
  const guest = await handlers.authorize(request({ room }, { Origin: origin }), token)
  assert.equal(guest.status, 200)
  assert.match(guest.headers.get('cache-control'), /\bno-store\b/)
  const cookie = guest.headers.get('set-cookie')
  assert.match(cookie, /HttpOnly; SameSite=Lax; Path=\/; Secure/)
  const cookiePair = cookie.split(';')[0]
  await handlers.authorize(request({ room }, { Origin: origin, Cookie: cookiePair }), token)
  await handlers.authorize(request({ room }, { Origin: origin, Cookie: cookiePair + 'bad' }), token)
  assert.equal(rooms.calls.guests[0].id, rooms.calls.guests[1].id)
  assert.notEqual(rooms.calls.guests[0].id, rooms.calls.guests[2].id)
  assert.equal(new Set(rooms.calls.guests.map(entry => entry.group)).size, 1)
})

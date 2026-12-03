import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { createWorkbench } from '../runtime/workbench.js'
import { createArtifactSharing } from '../runtime/artifact-sharing.js'
import { skillCatalog, nameOf, readsOf } from '../runtime/orchestration.js'

function fixture(t, sharing, sharedReview) {
  const path = mkdtempSync(join(tmpdir(), 'dsh-workbench-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  const a = 'session-alpha', b = 'session-bravo'
  const workspace = { id: 'test', path, sessionIds: [a, b] }
  const logs = new Map([[a, []], [b, []]])
  const log = (sid, type, data = {}) => logs.get(sid).push({ type, data, seq: logs.get(sid).length })
  const base = join(path, 'spark-output', 'design-workbench')
  const host = () => createWorkbench({
    workspaceRegistry: { list: () => [workspace], get: () => workspace },
    sessions: { get: id => ({ snapshotEvents: () => logs.get(id) }) },
    attachments: { fileHostPath: ref => join(path, ref.name) },
  }, { list: skillCatalog, name: nameOf, reads: readsOf }, sharing, sharedReview)
  let workbench = host()
  async function request(query = '', body, status = 200) {
    const res = await workbench.fetch(new Request('http://localhost/workbench?workspace=test' + query, body ? {
      method: 'POST', body: JSON.stringify({ workspaceId: 'test', ...body }), headers: { 'content-type': 'application/json' },
    } : {}))
    const value = await res.json()
    assert.equal(res.status, status, value.error)
    return value
  }
  async function prepare(sid, text, options = {}) {
    const payload = { action: 'prepare-send', requestId: randomUUID(), sessionId: sid, text, ...options }
    const result = await request('', payload)
    return { ...result, payload }
  }
  const turn = (sid, prepared, materials = []) => {
    log(sid, 'turn/start')
    log(sid, 'user/message', { source: { kind: 'user', rpcId: prepared.payload.requestId }, content: materials })
    log(sid, 'user/message', { source: { kind: 'runtime-context' }, content: [] })
  }
  const bind = (sid, decision, skill) => workbench.bindRequest({ decision, skill }, { agent: { id: sid } })
  const submit = (sid, taskId, skill, markdown) => workbench.submit({ taskId, skill, markdown }, sid)
  const list = async () => (await request()).tasks
  return { a, b, base, log, list, turn, prepare, bind, submit, request, reload: () => { workbench = host() } }
}

const spec = value => '# 页面生成规格：订单\n\n## 1. 页面摘要\n' + value +
  '\n## 2. 生成范围\n## 3. 跨实体任务流程\n## 4. 订单'
const review = '# PRD 审核记录\n\n状态：waiting_response\n\n## 需求初识\n订单\n## 审核结论\n权限待确认\n## 你还需要补充什么吗'
const filePart = name => ({ type: 'file', attachment: { attachmentId: name, name, bytes: 12 } })

test('空白和失败上传不建任务，普通对话保存回复，重试复用绑定', async t => {
  const f = fixture(t)
  assert.deepEqual(await f.list(), [])
  const chat = await f.prepare(f.a, '你好')
  assert.deepEqual(await f.list(), [])
  f.turn(f.a, chat)
  assert.equal((await f.bind(f.a, 'chat')).decision, 'chat')
  f.log(f.a, 'assistant/message', { message: { content: [{ type: 'text', text: '你好！' }] } })
  f.log(f.a, 'turn/end')
  assert.equal((await f.request('&conversation=' + f.a + '&request=' + chat.payload.requestId)).messages.at(-1).text, '你好！')
  const req = await f.prepare(f.a, '', { files: ['orders.md'] })
  f.turn(f.a, req, [filePart('orders.md')])
  const first = await f.bind(f.a, 'new', 'prd-review')
  f.reload()
  assert.equal((await f.request('', req.payload)).instruction, req.instruction)
  assert.equal((await f.bind(f.a, 'new', 'prd-review')).taskId, first.taskId)
  assert.equal((await f.list()).length, 1)
  assert.equal(first.materials[0].attachment.name, 'orders.md')
})

test('两会话各自独立登记，同会话切换后旧任务保留', async t => {
  const f = fixture(t)
  f.turn(f.a, await f.prepare(f.a, '审核订单'))
  const a = await f.bind(f.a, 'new', 'prd-review')
  f.turn(f.b, await f.prepare(f.b, '审核订单'))
  const b = await f.bind(f.b, 'new', 'prd-review')
  assert.notEqual(a.taskId, b.taskId)
  await Promise.all([f.submit(f.a, a.taskId, 'prd-review', review), f.submit(f.b, b.taskId, 'prd-review', review)])
  f.log(f.a, 'turn/end')
  f.turn(f.a, await f.prepare(f.a, '', { files: ['other-requirements.md'] }), [filePart('other-requirements.md')])
  const switched = await f.bind(f.a, 'new', 'page-spec')
  assert.notEqual(switched.taskId, a.taskId)
  await assert.rejects(f.submit(f.a, a.taskId, 'prd-review', review), /轮次/)
  assert.equal(readFileSync(join(f.base, a.taskId, 'prd-review-record.md'), 'utf8'), review)
})

test('同需求续做沿用任务、附件和原型目录，晚到的旧轮不能覆盖文件', async t => {
  const f = fixture(t)
  const oldRequest = await f.prepare(f.a, '订单页面', { files: ['prd-v1.md'] })
  f.turn(f.a, oldRequest, [filePart('prd-v1.md')])
  const a = await f.bind(f.a, 'new', 'page-spec')
  await f.submit(f.a, a.taskId, 'page-spec', spec('旧规则'))
  const late = f.submit(f.a, a.taskId, 'page-spec', spec('晚到的旧规则'))
  f.log(f.a, 'turn/end')
  f.turn(f.a, await f.prepare(f.a, '', { taskId: a.taskId, files: ['prd-v2.md'] }), [filePart('prd-v2.md')])
  await assert.rejects(late, /轮次|切换/)
  const revised = await f.bind(f.a, 'continue', 'page-spec')
  assert.equal(revised.taskId, a.taskId)
  assert.deepEqual(revised.materials.map(item => item.attachment.name), ['prd-v1.md', 'prd-v2.md'])
  await f.submit(f.a, a.taskId, 'page-spec', spec('新规则'))
  assert.equal(readFileSync(join(f.base, a.taskId, 'page-spec.md'), 'utf8'), spec('新规则'))
  f.log(f.a, 'turn/end')
  f.turn(f.a, oldRequest, [filePart('prd-v1.md')])
  await assert.rejects(f.submit(f.a, a.taskId, 'page-spec', spec('重新投递的旧规则')), /轮次/)
  assert.equal(readFileSync(join(f.base, a.taskId, 'page-spec.md'), 'utf8'), spec('新规则'))
  f.log(f.a, 'turn/end')
  const prototype = join(f.base, a.taskId, 'ux-proto-g')
  mkdirSync(prototype)
  writeFileSync(join(prototype, 'page.tsx'), 'existing')
  f.turn(f.a, await f.prepare(f.a, '改一下按钮', { taskId: a.taskId }))
  const resumed = await f.bind(f.a, 'continue', 'ux-proto-g')
  assert.equal(resumed.taskId, a.taskId)
  assert.match(resumed.instruction, /本轮已登记上游产物：.*page-spec.md/)
  assert.equal(readFileSync(join(prototype, 'page.tsx'), 'utf8'), 'existing')
  assert.equal((await f.list()).length, 1)
})

test('新版审核使上一版基线和页面规格过期，完成更新后可继续生成', async t => {
  const f = fixture(t)
  const headings = ['背景与目标', '功能与变更清单', '谁能做什么', '每件事怎么完成',
    '要遵守什么规则', '会出现哪些状态', '遇到特殊情况怎么办', '会影响哪些记录和系统',
    '这次明确不做什么', '体验定案', '做成后应该看到什么结果']
  const baseline = rules => '# 正式需求基线\n\n基线状态：formal\n' + rules + '\n' +
    headings.map((title, i) => '## §' + (i + 1) + ' ' + title).join('\n')
  const begin = async (text, skill, decision) => {
    f.turn(f.a, await f.prepare(f.a, text))
    return f.bind(f.a, decision, skill)
  }
  const { taskId } = await begin('审核订单', 'prd-review', 'new')
  await f.submit(f.a, taskId, 'prd-review', baseline('旧规则'))
  f.log(f.a, 'turn/end')
  await begin('生成页面规格', 'page-spec', 'continue')
  await f.submit(f.a, taskId, 'page-spec', spec('旧规格'))
  f.log(f.a, 'turn/end')
  await begin('重新审核新版订单要求', 'prd-review', 'continue')
  await f.submit(f.a, taskId, 'prd-review', review)
  const pending = await f.request('&task=' + taskId)
  assert.equal(pending.pending.key, 'prd-review-record')
  assert.equal(pending.manifest.skills['prd-review'].stale, true)
  assert.equal(pending.manifest.skills['page-spec'].stale, true)
  f.log(f.a, 'turn/end')
  await assert.rejects(begin('先出规格', 'page-spec', 'continue'), /基线已过期/)
  f.log(f.a, 'turn/end')
  await begin('批准新版条款', 'prd-review', 'continue')
  await f.submit(f.a, taskId, 'prd-review', baseline('新规则'))
  f.log(f.a, 'turn/end')
  const resumed = await begin('按新基线出规格', 'page-spec', 'continue')
  assert.equal(resumed.taskId, taskId)
  assert.match(resumed.instruction, /本轮已登记上游产物：.*prd-review.md/)
})

test('sharing validates the confirmed specification and exports one immutable snapshot without modifying tasks', async t => {
  const remoteCalls = []
  const id = randomUUID()
  const link = 'https://review.example.test/r/' + 'a'.repeat(43)
  const sharing = createArtifactSharing({
    UXBP_REVIEW_BASE_URL: 'https://review.example.test',
    UXBP_REVIEW_PUBLISH_KEY: 'test-only-publisher-key',
    UXBP_REVIEW_IDEMPOTENCY_SECRET: 'test-only-idempotency-key',
  }, async (url, options) => {
    const payload = options.body ? JSON.parse(options.body) : null
    remoteCalls.push({ url, options, payload })
    const record = { id, title: '页面生成规格：订单', state: 'active', url: link, createdAt: '2026-01-01T00:00:00Z' }
    if (options.method === 'GET') return Response.json({ shares: [record] })
    if (url.pathname.endsWith('/revoke')) return Response.json({ ...record, state: 'revoked', url: null })
    return Response.json(record)
  })
  const f = fixture(t, sharing)
  f.turn(f.a, await f.prepare(f.a, '订单页面'))
  const { taskId } = await f.bind(f.a, 'new', 'page-spec')
  const markdown = spec('第一版')
  await f.submit(f.a, taskId, 'page-spec', markdown)
  const artifactQuery = '&task=' + taskId + '&artifact=page-spec'
  const version = (await f.request(artifactQuery)).artifact
  const args = { action: 'publish-artifact', taskId, artifactKey: 'page-spec', expectedSha256: version.sha256, confirmed: true }
  const manifestPath = join(f.base, taskId, 'manifest.json')
  const contentPath = join(f.base, taskId, 'page-spec.md')
  const localBefore = [readFileSync(manifestPath), readFileSync(contentPath), readFileSync(join(f.base, 'tasks.json'))]

  await f.request('', { ...args, confirmed: false }, 400)
  await f.request('', { ...args, artifactKey: 'prd-review' }, 400)
  await f.request('', { ...args, markdown: '# overwrite' }, 400)
  const changed = await f.request('', { ...args, expectedSha256: '0'.repeat(64) }, 409)
  assert.equal(changed.code, 'ARTIFACT_CHANGED')
  assert.deepEqual(remoteCalls, [])
  const published = await f.request('', args)
  assert.equal(published.url, link)
  assert.equal(remoteCalls[0].options.redirect, 'error')
  assert.deepEqual(Object.keys(remoteCalls[0].payload).sort(), ['markdown', 'title', 'versionKey'])
  assert.equal(remoteCalls[0].payload.markdown, markdown)
  assert.match(remoteCalls[0].payload.versionKey, /^[a-f0-9]{64}$/)
  assert.equal(remoteCalls[0].options.headers.Authorization, 'Bearer test-only-publisher-key')
  assert.equal((await f.request('', args)).id, published.id)
  assert.equal(remoteCalls[0].payload.versionKey, remoteCalls[1].payload.versionKey)
  assert.equal((await f.request('', { action: 'list-artifact-shares' })).shares[0].url, link)
  const revoked = await f.request('', { action: 'revoke-artifact-share', shareId: id })
  assert.equal(revoked.state, 'revoked')
  assert.equal(revoked.url, null)
  assert.deepEqual([readFileSync(manifestPath), readFileSync(contentPath), readFileSync(join(f.base, 'tasks.json'))], localBefore)

  writeFileSync(contentPath, spec('文件在工作台之外被更改'))
  await f.request('', args, 422)
  assert.equal(remoteCalls.length, 4)
})

test('unconfigured review sharing does not alter the existing workbench', async t => {
  const f = fixture(t, createArtifactSharing({}))
  assert.deepEqual(await f.list(), [])
  await f.request('', { action: 'list-artifact-shares' }, 503)
  await f.request('', { action: 'publish-artifact' }, 503)
})

test('task review confirms all formal artifacts and blocks a changed selection before upload', async t => {
  const uploads = []
  const id = randomUUID()
  const sharing = createArtifactSharing({
    UXBP_REVIEW_BASE_URL: 'https://review.example.test',
    UXBP_REVIEW_PUBLISH_KEY: 'test-only-publisher',
    UXBP_REVIEW_IDEMPOTENCY_SECRET: 'test-only-idempotency',
  }, async (url, { body }) => {
    assert.equal(url.pathname, '/api/publisher/task-shares')
    uploads.push(body)
    return Response.json({ id, title: '订单', kind: 'task', state: 'active',
      url: 'https://review.example.test/r/' + 'a'.repeat(43), createdAt: '2026-01-01T00:00:00Z' })
  })
  const f = fixture(t, sharing)
  f.turn(f.a, await f.prepare(f.a, '订单'))
  const { taskId } = await f.bind(f.a, 'new', 'page-spec')
  const markdown = spec('第一版')
  await f.submit(f.a, taskId, 'page-spec', markdown)
  const dir = join(f.base, taskId)
  const manifestPath = join(dir, 'manifest.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const flow = '<!doctype html><html><body>已登记泳道图</body></html>'
  mkdirSync(join(dir, 'solution-swimlane'))
  const flowPath = join(dir, 'solution-swimlane', 'solution_swimlane.html')
  writeFileSync(flowPath, flow)
  manifest.skills['solution-swimlane'] = { format: 'html',
    path: 'spark-output/design-workbench/' + taskId + '/solution-swimlane/solution_swimlane.html',
    sha256: createHash('sha256').update(flow).digest('hex') }
  manifest.skills.board = { ...manifest.skills['page-spec'], skill: 'board', stale: true }
  writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8')
  const preview = { action: 'preview-task-review', taskId }
  const plan = await f.request('', preview)
  assert.deepEqual(plan.items.map(item => item.key), ['page-spec', 'solution-swimlane'])
  assert.deepEqual(plan.excluded.map(item => item.key), ['board'])
  assert.equal(plan.blocked, false)
  assert.deepEqual(uploads, [])
  const publish = { action: 'publish-task-review', taskId, expectedDigest: plan.digest, confirmed: true }
  await f.request('', { ...publish, items: ['page-spec'] }, 400)
  writeFileSync(flowPath, flow + '<!-- changed -->')
  assert.equal((await f.request('', publish, 409)).code, 'ARTIFACT_CHANGED')
  assert.equal((await f.request('', preview)).blocked, true)
  assert.deepEqual(uploads, [])
  writeFileSync(flowPath, flow)
  const snapshot = await f.request('', publish)
  assert.equal(snapshot.kind, 'task')
  assert.deepEqual([...uploads[0].keys()], ['manifest', 'content-0', 'content-1'])
  const metadata = JSON.parse(uploads[0].get('manifest'))
  assert.deepEqual(Object.keys(metadata).sort(), ['items', 'title', 'versionKey'])
  assert.deepEqual(metadata.items.map(item => item.format), ['markdown', 'html'])
  assert.equal(await uploads[0].get('content-0').text(), markdown)
  assert.equal(await uploads[0].get('content-1').text(), flow)
  assert.equal(readFileSync(manifestPath, 'utf8'), JSON.stringify(manifest))
  await f.request('', publish)
  assert.equal(JSON.parse(uploads[1].get('manifest')).versionKey, metadata.versionKey)
  manifest.skills.board.stale = false
  manifest.skills.board.reviewStatus = 'waiting_response'
  writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8')
  assert.equal((await f.request('', publish, 409)).code, 'ARTIFACT_CHANGED')
  const refreshed = await f.request('', preview)
  await f.request('', { ...publish, expectedDigest: refreshed.digest })
  assert.equal(JSON.parse(uploads[2].get('manifest')).versionKey, metadata.versionKey)
})


test('shared review publishes through the CloudBase task plan and exposes comments', async t => {
  const calls = []
  const shared = {
    enabled: true,
    async publishTask(payload) {
      calls.push(['publish', payload])
      return { review: { id: 'review-1', title: payload.title, state: 'active' } }
    },
    async list() { calls.push(['list']); return [{ id: 'review-1', title: '订单', state: 'active', items: [] }] },
    async detail(id) { calls.push(['detail', id]); return { review: { id, title: '订单', state: 'active' }, items: [{ id: 'item-1', title: '页面生成规格', format: 'markdown', content: '# 订单' }] } },
    async comments(id) { calls.push(['comments', id]); return [{ id: 'thread-1', comments: [{ id: 'comment-1', userId: 'dsh-lead', body: '请确认' }] }] },
    async comment(id, payload) { calls.push(['comment', id, payload]); return { id: 'thread-2' } },
    async revoke(id) { calls.push(['revoke', id]); return { review: { id, state: 'revoked' } } },
  }
  const f = fixture(t, createArtifactSharing({}), shared)
  f.turn(f.a, await f.prepare(f.a, '订单页面'))
  const { taskId } = await f.bind(f.a, 'new', 'page-spec')
  await f.submit(f.a, taskId, 'page-spec', spec('共享评审'))
  const plan = await f.request('', { action: 'preview-shared-review', taskId })
  assert.equal(plan.blocked, false)
  const published = await f.request('', { action: 'publish-shared-review', taskId, expectedDigest: plan.digest, confirmed: true })
  assert.equal(published.review.id, 'review-1')
  assert.equal(calls[0][0], 'publish')
  assert.equal(calls[0][1].items[0].key, 'page-spec')
  assert.match(calls[0][1].items[0].bytes.toString('utf8'), /共享评审/)
  assert.equal((await f.request('', { action: 'list-shared-reviews' })).reviews[0].id, 'review-1')
  assert.equal((await f.request('', { action: 'shared-review-detail', reviewId: 'review-1' })).items[0].id, 'item-1')
  assert.equal((await f.request('', { action: 'shared-review-comments', reviewId: 'review-1' })).threads[0].id, 'thread-1')
  await f.request('', { action: 'add-shared-review-comment', reviewId: 'review-1', body: '同意' })
  assert.deepEqual(calls.at(-1), ['comment', 'review-1', { body: '同意', threadId: undefined }])
  assert.equal((await f.request('', { action: 'revoke-shared-review', reviewId: 'review-1' })).review.state, 'revoked')
})

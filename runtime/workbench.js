import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { completedFor, emptyManifest, normalizeSkillId } from './state.js'
import { classifyPrdReview, validateMarkdown } from './artifacts.js'
import { recommendHandoff } from './orchestration.js'
import { inspectPrototype, preparePrototype, rankPrototypes } from './prototype-reuse.js'
import { createArtifactSharing, sharingError } from './artifact-sharing.js'
import { createSharedReview } from './shared-review.js'
import { runAssistantSpike } from './assistant-spike.js'
import { exportReviewPrototype, reviewExportVersion } from '../.agents/skills/ux-proto-g/assets/core/review-export.mjs'
import { assertReviewHtml, previewContentPolicy, reviewLimits, validReviewTitle } from '../apps/artifact-review/lib/task-contract.mjs'

const limit = 320_000
const sessionPattern = /^[A-Za-z0-9._-]{8,120}$/
const taskPattern = /^T-[A-Za-z0-9-]{4,100}$/
const requestPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const digest = data => createHash('sha256').update(data).digest('hex')
const confirmationSkills = new Set(['uxs', 'board'])
const closingSkills = new Set(['uxs', 'ux-proto-g', 'solution-swimlane', 'edge', 'board'])
const swimlanePath = 'solution-swimlane/solution_swimlane.html'
const pendingStatuses = ['waiting_response', 'ready_for_confirmation']
const execFileAsync = promisify(execFile)

function openDesktopPath(path) {
  if (process.platform === 'win32') {
    const executable = join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    // Pass the verified path as data so spaces and special characters stay literal.
    const command = "$ErrorActionPreference = 'Stop'; $launch = [System.Diagnostics.ProcessStartInfo]::new(); " +
      '$launch.FileName = $env:UXBP_PREVIEW_PATH; $launch.UseShellExecute = $true; [System.Diagnostics.Process]::Start($launch) | Out-Null'
    return execFileAsync(executable, ['-NoProfile', '-NonInteractive', '-Command', command], {
      windowsHide: true, timeout: 8000, env: { ...process.env, UXBP_PREVIEW_PATH: path },
    })
  }
  return process.platform === 'darwin'
    ? execFileAsync('/usr/bin/open', ['--', path], { timeout: 8000 })
    : execFileAsync('xdg-open', [path], { timeout: 8000 })
}

function contained(root, path) {
  const local = relative(root, path)
  if (!local || local === '..' || local.startsWith('..' + sep) || isAbsolute(local)) {
    throw new Error('文件必须位于已选工作区')
  }
  return local
}

function sameDirectory(root, path) {
  const local = relative(resolve(root), resolve(path))
  return local === '' || (local !== '..' && !local.startsWith('..' + sep) && !isAbsolute(local))
}

function directory(root, parts, create) {
  let current = root
  for (const part of parts) {
    current = join(current, part)
    if (create) {
      try { mkdirSync(current) } catch (error) { if (error.code !== 'EEXIST') throw error }
    }
    const info = lstatSync(current)
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('工作台目录不能是文件或链接')
    contained(root, realpathSync(current))
  }
  return current
}

export function createWorkbench(ctx, catalog, artifactSharing = createArtifactSharing(), sharedReview = createSharedReview(), pluginVersion = '') {
  const registry = ctx.workspaceRegistry
  const skills = catalog.list()
  const knownSkills = new Set(skills.map(skill => skill.id))
  const renamedSkillArtifactLabels = new Map([
    ['uxs', '体验策略'],
    ['problem-framing', '问题与业务方案'],
    ['page-spec', '页面规格'],
    ['ux-proto-g', '交互原型'],
  ])
  const skillNames = new Set([...skills.map(skill => skill.name), '需求审核与基线', ...renamedSkillArtifactLabels.values()])
  const queues = new Map()

  function serialize(key, task) {
    const previous = queues.get(key) ?? Promise.resolve()
    const current = previous.then(task, task)
    queues.set(key, current.then(() => {}, () => {}))
    return current
  }

  const baseDir = (workspace, create) => directory(workspace.path, ['spark-output', 'design-workbench'], create)
  const taskDir = (workspace, taskId, create) => {
    if (!taskPattern.test(taskId)) throw new Error('无效的任务标识')
    return directory(workspace.path, ['spark-output', 'design-workbench', taskId], create)
  }
  function atomicWrite(dir, name, bytes) {
    const target = join(dir, name)
    try {
      const info = lstatSync(target)
      if (info.isSymbolicLink() || !info.isFile()) throw new Error('目标必须是普通文件')
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    const temporary = join(dir, '.' + name + '-' + randomUUID() + '.tmp')
    writeFileSync(temporary, bytes, { flag: 'wx' })
    try { renameSync(temporary, target) } catch (error) {
      try { unlinkSync(temporary) } catch {}
      throw error
    }
  }

  function readIndexFile(dir) {
    const file = join(dir, 'tasks.json')
    try {
      const info = lstatSync(file)
      if (info.isSymbolicLink() || !info.isFile()) throw new Error('无效的任务索引')
      const parsed = JSON.parse(readFileSync(file, 'utf8'))
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks)) throw new Error('无效的任务索引')
      return {
        version: 1,
        next: Number.isSafeInteger(parsed.next) && parsed.next > 0 ? parsed.next : 1,
        sends: parsed.sends ?? {},
        tasks: parsed.tasks.filter(task => task && taskPattern.test(task.id)).map(task => ({
          ...task,
          skills: [...new Set((task.skills ?? []).map(normalizeSkillId))],
          lastSkill: normalizeSkillId(task.lastSkill),
        })),
      }
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw new Error('无法读取工作区的任务索引')
    }
  }

  function saveIndex(workspace, index) {
    atomicWrite(baseDir(workspace, true), 'tasks.json', JSON.stringify(index))
  }

  async function listSessions(workspace, includeBlank = false) {
    const controller = ctx.sessionController
    if (typeof controller?.list !== 'function') return []
    let value
    try { value = await controller.list({}, AbortSignal.timeout(5000)) } catch { return [] }
    if (value?.ok === true) value = value.value
    if (value?.ok === false) return []
    const rows = value?.items ?? value?.rows ?? value?.sessions ?? (Array.isArray(value) ? value : [])
    const archived = new Set(registry.archivedSessionIds ?? [])
    return rows
      .map(row => ({
        id: row?.sessionId ?? row?.id,
        title: row?.projections?.values?.title || '未命名会话',
        cwd: row?.cwd ?? null,
        updatedAt: row?.updatedAt ?? row?.time ?? null,
        origin: row?.origin ?? null,
        blank: row?.blank === true,
      }))
      .filter(row => row.id && row.origin !== 'subagent' && (includeBlank || !row.blank) && !archived.has(row.id) &&
        (workspace.sessionIds?.includes(row.id) ||
          Boolean(row.cwd && sameDirectory(workspace.path, row.cwd))))
      .sort((a, b) => (Number(b.updatedAt) || Date.parse(b.updatedAt) || 0) - (Number(a.updatedAt) || Date.parse(a.updatedAt) || 0))
  }

  async function createSession(workspace) {
    const value = await ctx.sessionController.create({ workspaceId: workspace.id })
    const created = value?.ok === true ? value.value : value
    if (!created?.sessionId) throw new Error(value?.error?.message || '无法创建会话')
    return created.sessionId
  }

  async function sessionBelongs(workspace, sessionId) {
    if (workspace.sessionIds?.includes(sessionId)) return true
    const live = ctx.sessions?.get?.(sessionId)
    const cwd = live?.header?.cwd ?? live?.cwd
    if (cwd && sameDirectory(workspace.path, cwd)) return true
    const sessions = await listSessions(workspace, true)
    return sessions.some(session => session.id === sessionId)
  }

  async function workspaceForSession(sessionId) {
    const workspaces = registry.list()
    const registered = workspaces.find(item => item.sessionIds?.includes(sessionId))
    if (registered) return registered
    const live = ctx.sessions?.get?.(sessionId)
    const cwd = live?.header?.cwd ?? live?.cwd
    if (cwd) {
      const workspace = workspaces.find(item => sameDirectory(item.path, cwd))
      if (workspace) return workspace
    }
    for (const workspace of workspaces) {
      const sessions = await listSessions(workspace)
      if (sessions.some(session => session.id === sessionId)) return workspace
    }
    throw new Error('该会话不属于任何已登记工作区')
  }

  function seqOf(sessionId) {
    const live = ctx.sessions?.get?.(sessionId)
    return Number.isSafeInteger(live?.seq) ? live.seq : 0
  }

  function taskPath(workspace, taskId, skill) {
    const dir = taskDir(workspace, taskId, true)
    return join(dir, skill + '.md')
  }

  function loadManifest(workspace, taskId) {
    try {
      const file = join(taskDir(workspace, taskId, false), 'manifest.json')
      const info = lstatSync(file)
      if (info.isSymbolicLink() || !info.isFile()) return emptyManifest(workspace.id, taskId)
      const parsed = JSON.parse(readFileSync(file, 'utf8'))
      if (!parsed || parsed.taskId !== taskId || typeof parsed.skills !== 'object' || parsed.skills === null) {
        return emptyManifest(workspace.id, taskId)
      }
      const skills = { ...parsed.skills }
      if (skills.uxb) {
        if (!skills.uxs) skills.uxs = { ...skills.uxb, skill: 'uxs' }
        delete skills.uxb
      }
      return {
        version: 1,
        workspaceId: workspace.id,
        taskId,
        sessionId: parsed.sessionId ?? '',
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
        skills,
      }
    } catch { return emptyManifest(workspace.id, taskId) }
  }

  function saveManifest(workspace, taskId, manifest) {
    manifest.updatedAt = new Date().toISOString()
    atomicWrite(taskDir(workspace, taskId, true), 'manifest.json', JSON.stringify(manifest))
  }

  function latestSkill(manifest) {
    return Object.values(manifest.skills).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0]?.skill
  }

  function nextForTask(task, manifest) {
    const record = manifest.skills['prd-review-record']
    if ((!manifest.skills['prd-review'] || manifest.skills['prd-review'].stale) && record &&
        ['waiting_response', 'no_confirmation_required'].includes(record.reviewStatus)) {
      return [{
        id: 'prd-review',
        name: catalog.name('prd-review'),
        reason: record.reviewStatus === 'waiting_response'
          ? '先回复并关闭审核记录中的待确认项，再复核生成正式基线。'
          : '审核记录已无阻断，复核后生成正式基线。',
      }]
    }
    return task?.lastSkill ? recommendHandoff(completedFor(manifest), task.lastSkill) : []
  }

  function summary(task) {
    return {
      id: task.id,
      title: task.title,
      status: task.status,
      sessionId: task.sessionId,
      segments: task.segments,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      skills: [...new Set((task.skills ?? []).map(normalizeSkillId))],
      lastSkill: task.lastSkill ? normalizeSkillId(task.lastSkill) : null,
      round: task.round ?? null,
    }
  }

  function artifactLabel(key, entry) {
    if (key === 'prd-review-record') return '需求审核记录'
    if (key === 'prd-review') return '正式需求基线'
    const skill = normalizeSkillId(entry.skill ?? key)
    return renamedSkillArtifactLabels.get(skill) ?? catalog.name(skill)
  }

  function artifactEditable(task, manifest, key, entry) {
    return task.status === 'active' &&
      key === 'prd-review-record' &&
      entry.artifactKind === 'review-record' &&
      !manifest.skills['prd-review']
  }

  function artifactMeta(workspace, task, manifest, key, entry) {
    return {
      key,
      skill: entry.skill ?? key,
      label: artifactLabel(key, entry),
      artifactKind: entry.artifactKind ?? 'artifact',
      reviewStatus: entry.reviewStatus ?? '',
      editable: artifactEditable(task, manifest, key, entry),
      manualLock: entry.manualLock === true,
      origin: entry.origin ?? 'model',
      stale: entry.stale === true,
      updatedAt: entry.updatedAt ?? '',
      sha256: entry.sha256 ?? '',
      title: entry.title ?? '',
      format: entry.format ?? 'markdown',
    }
  }

  function readArtifact(workspace, taskId, entry, maxBytes = Infinity) {
    const dir = taskDir(workspace, taskId, false)
    const requested = resolve(workspace.path, entry.path)
    contained(dir, realpathSync(requested))
    const info = lstatSync(requested)
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('产物必须是普通文件')
    if (info.size > maxBytes) throw new Error('产物超过评审大小上限')
    const bytes = readFileSync(requested)
    if (digest(bytes) !== entry.sha256) throw new Error('产物被修改')
    return bytes
  }

  async function openPrototype(workspace, taskId) {
    if (!process.versions.electron || process.env.ELECTRON_RUN_AS_NODE !== '1') {
      throw new Error('请在本机 Harness 桌面端打开页面原型')
    }
    const task = findTask(loadIndex(workspace), taskId)
    const entry = loadManifest(workspace, task.id).skills['ux-proto-g']
    if (!entry || entry.stale) throw new Error('当前任务没有可打开的页面原型')
    readArtifact(workspace, task.id, entry)
    const folder = directory(taskDir(workspace, task.id, false), ['ux-proto-g'], false)
    const index = join(folder, 'index.html')
    try {
      const info = lstatSync(index)
      if (info.isFile() && !info.isSymbolicLink()) {
        contained(folder, realpathSync(index))
        await openDesktopPath(index)
        return { opened: 'browser' }
      }
    } catch {
      // The folder is still useful when the HTML entry is missing or cannot be opened.
    }
    try {
      await openDesktopPath(folder)
      return { opened: 'folder' }
    } catch {
      throw new Error('无法打开原型文件夹：' + folder)
    }
  }

  function artifactList(workspace, task, manifest) {
    const dir = taskDir(workspace, task.id, false)
    return Object.entries(manifest.skills)
      .flatMap(([key, entry]) => {
        try {
          const file = resolve(workspace.path, entry.path)
          contained(dir, file)
          contained(dir, realpathSync(file))
          if (lstatSync(file).isFile()) return [artifactMeta(workspace, task, manifest, key, entry)]
        } catch (error) {
          if (error.code === 'ENOENT') {
            return [{ ...artifactMeta(workspace, task, manifest, key, entry), missing: true, editable: false }]
          }
        }
        return []
      })
      .sort((a, b) => {
        const order = task.skills ?? []
        const rank = item => {
          const index = order.indexOf(normalizeSkillId(item.key === 'prd-review-record' ? 'prd-review' : item.skill))
          return index < 0 ? order.length : index
        }
        return rank(a) - rank(b) || Number(b.key === 'prd-review-record') - Number(a.key === 'prd-review-record')
      })
  }

  function taskDetail(workspace, task, manifest) {
    const artifacts = artifactList(workspace, task, manifest)
    const available = artifacts.filter(item => !item.missing)
    const record = available.find(item => item.key === 'prd-review-record')
    let reviewReplyReceived = false
    if (record) {
      try {
        const markdown = readArtifact(workspace, task.id, manifest.skills[record.key]).toString('utf8')
        const fields = markdown.matchAll(/^[ \t]*[-*][ \t]+产品回复[：:][ \t]*([^\r\n]*)((?:\r?\n[ \t]+\d+[.)][ \t]+[^\r\n]+)*)/gm)
        reviewReplyReceived = [...fields].some(([, inline, items]) =>
          [inline, ...items.split(/\r?\n/).map(line => line.replace(/^\s*\d+[.)]\s*/, ''))].some(value => {
            const reply = value.trim().replace(/^[`*_]+|[`*_]+$/g, '').trim()
            return reply && !/^(?:无|(?:待|未|尚未|暂无|没有)(?:产品|用户)?(?:回复|确认|提供)|不适用|(?:未|待)填写|[-—…。\.]+)[。.]?$/.test(reply)
          }))
      } catch {}
    }
    const availableSkills = Object.fromEntries(available.map(({ key }) => [key, manifest.skills[key]]))
    const pending = available.find(item => !item.stale && pendingStatuses.includes(item.reviewStatus) &&
      (item.key !== 'prd-review-record' || !availableSkills['prd-review'] || availableSkills['prd-review'].stale)) ?? null
    const current = available.find(item => item.key === task.round?.skill ||
      (task.round?.skill === 'prd-review' && item.key === 'prd-review-record' && !availableSkills['prd-review']))
    const entry = current && manifest.skills[current.key]
    let output = null
    if (current && !current.stale && entry?.roundId === task.round?.id) {
      try { readArtifact(workspace, task.id, entry); output = current } catch {}
    }
    const finish = task.status === 'active' && !pending && output && closingSkills.has(output.skill) &&
      (!confirmationSkills.has(output.skill) || output.reviewStatus === 'formal') &&
      (output.skill !== 'solution-swimlane' || output.format === 'html') ? output : null
    return { task: summary(task), manifest, artifacts, pending, output, finish, reviewReplyReceived,
      next: pending ? [] : nextForTask(task, { ...manifest, skills: availableSkills }) }
  }

  function taskPathExists(dir, taskId) {
    try {
      lstatSync(join(dir, taskId))
      return true
    } catch (error) {
      if (error.code === 'ENOENT') return false
      throw new Error('无法检查工作区的任务目录')
    }
  }

  function loadIndex(workspace, reconcile = false) {
    let dir
    try { dir = baseDir(workspace, true) } catch { throw new Error('无法访问工作区的任务目录') }
    const index = readIndexFile(dir) ?? { version: 1, next: 1, tasks: [] }
    const count = index.tasks.length
    if (reconcile) index.tasks = index.tasks.filter(task => taskPathExists(dir, task.id))
    if (migrateTaskTitles(index) || count !== index.tasks.length) {
      baseDir(workspace, false)
      atomicWrite(dir, 'tasks.json', JSON.stringify(index))
    }
    return index
  }

  function pauseOthers(workspace, index, exceptId) {
    let changed = false
    const now = new Date().toISOString()
    for (const task of index.tasks) {
      if (task.id === exceptId || task.status !== 'active') continue
      const last = task.segments?.[task.segments.length - 1]
      if (last && last.endSeq === null) last.endSeq = seqOf(task.sessionId)
      task.status = 'paused'
      task.updatedAt = now
      changed = true
    }
    return changed
  }

  function promptFor(task, skill, text, upstream = []) {
    return [
      '【设计工作台任务 ' + task.id + '】',
      '任务：' + task.title,
      '本轮 Skill：' + skill + '（' + catalog.name(skill) + '）',
      '任务目录：spark-output/design-workbench/' + task.id + '/',
      '禁止直接写 spark-output/ 根目录；正式产物只能通过 submit_design_artifact 登记。',
      '读取上游时优先读任务目录内文件，不要读写 spark-output/ 根目录副本。',
      ...upstream.map(entry => '本轮已登记上游产物：' + entry.path),
      skill === 'ux-proto-g' ? '独立原型工作区固定为本任务目录下的 ux-proto-g/。使用列出的正式页面规格及本轮用户材料；只有用户材料时直接使用，遇到影响设计的关键缺口先确认。按 Skill 的发行流程完成本轮构建，成功或降级后提交构建摘要。' : '',
      task.round?.prototype?.sourceId ? '用户已确认复用 ' + task.round.prototype.sourceId + '。工作台已在本轮 ux-proto-g/ 准备底稿。检查现有页面，保留未受影响的模块，只改本轮需求涉及的部分；不要改动历史任务。' : '',
      skill === 'solution-swimlane' ? '本次工作台任务使用已登记的页面规格作为输入。将泳道图 HTML 与 .work 输出定位到本任务目录下的 solution-swimlane/，保留 Skill 中的渲染和校验。只在 HTML 校验通过后登记产物。' : '',
      '',
      String(text ?? '').trim() || '请按该 Skill 的规则继续本轮任务。',
      '',
      '完成任务后必须调用 submit_design_artifact 登记产物：',
      '  taskId: ' + task.id,
      '  skill: ' + skill,
      '  markdown: 完整 Markdown 正文',
      '  title: 当前产物的名称（可省略）',
      skill === 'prd-review' ? '若存在阻断或建议，按「PRD 审核记录」格式提交；工作台会保存为 prd-review-record.md，正式基线仍写入 prd-review.md。' : '',
      skill === 'uxs' ? '将完整可确认的策略稿登记为 stage=confirmation，待用户在工作台确认；若仍需补资料，使用 stage=proposal。' : '',
      skill === 'board' ? '多方案提案登记为 stage=proposal。用户选定方案且完整设计变量已写入后，登记为 stage=confirmation，由用户在工作台确认。' : '',
    ].join('\n')
  }

  function stripLegacySkillTitle(value) {
    const title = typeof value === 'string' ? value.trim() : ''
    if (skillNames.has(title)) return ''
    const separator = title.indexOf(' · ')
    if (separator >= 0 && skillNames.has(title.slice(0, separator))) {
      return title.slice(separator + 3).trim()
    }
    return title
  }

  function migrateTaskTitles(index) {
    let changed = false
    for (const task of index.tasks) {
      if (task.titleSource !== 'auto' && task.titleSource !== 'ai') continue
      task.title = stripLegacySkillTitle(task.title) || task.id
      task.titleSource = 'legacy'
      changed = true
    }
    return changed
  }

  function titleFromInput(body, taskId) {
    const firstLine = typeof body.text === 'string' ? body.text.trim().split(/\r\n?|\n/, 1)[0].trim().replace(/\s+/g, ' ') : ''
    const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : ''
    const title = firstLine || fileName || stripLegacySkillTitle(body.title) || taskId
    const chars = Array.from(title)
    return chars.length > 36 ? chars.slice(0, 35).join('') + '…' : title
  }

  async function createTask(workspace, body) {
    const skill = normalizeSkillId(String(body.skill ?? ''))
    if (!knownSkills.has(skill)) throw new Error('请选择有效的 Skill')
    if (skill === 'ux-proto-g') return startPrototype(workspace, body)
    const sessionId = String(body.sessionId ?? '')
    if (!sessionPattern.test(sessionId)) throw new Error('请选择会话')
    if (!await sessionBelongs(workspace, sessionId)) throw new Error('所选会话不属于当前工作区')
    const index = loadIndex(workspace)
    pauseOthers(workspace, index, '')
    const now = new Date().toISOString()
    const date = now.slice(0, 10).replace(/-/g, '')
    let id = `T-${date}-${String(index.next).padStart(2, '0')}`
    while (existsSync(join(baseDir(workspace, false), id))) {
      index.next += 1
      id = `T-${date}-${String(index.next).padStart(2, '0')}`
    }
    index.next += 1
    const task = {
      id,
      title: titleFromInput(body, id),
      titleSource: 'input',
      status: 'active',
      sessionId,
      segments: [{ startSeq: seqOf(sessionId), endSeq: null }],
      createdAt: now,
      updatedAt: now,
      skills: [skill],
      lastSkill: skill,
      round: { id: randomUUID(), skill, startedAt: Date.now() },
    }
    taskDir(workspace, id, true)
    saveManifest(workspace, id, emptyManifest(workspace.id, id, sessionId))
    index.tasks.push(task)
    saveIndex(workspace, index)
    return { task: summary(task), prompt: promptFor(task, skill, body.text) }
  }

  function findTask(index, taskId) {
    const task = index.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('找不到该任务')
    return task
  }

  function prototypeUpstream(workspace, task) {
    if (!task) return null
    const manifest = loadManifest(workspace, task.id)
    if (completedFor(manifest).includes('page-spec')) {
      const entry = manifest.skills['page-spec']
      return { taskId: task.id, entry, content: readArtifact(workspace, task.id, entry) }
    }
    const previous = task.round?.prototype?.upstream
    if (!previous) return null
    const entry = loadManifest(workspace, previous.taskId).skills['page-spec']
    if (!entry || entry.stale || entry.sha256 !== previous.sha256) return null
    return { taskId: previous.taskId, entry, content: readArtifact(workspace, previous.taskId, entry) }
  }

  function prototypeCandidate(workspace, task) {
    const manifest = loadManifest(workspace, task.id)
    const artifact = manifest.skills['ux-proto-g']
    if (!artifact) throw new Error('该任务没有已登记的原型')
    const registered = readArtifact(workspace, task.id, artifact).toString('utf8')
    const root = directory(taskDir(workspace, task.id, false), ['ux-proto-g'], false)
    const info = inspectPrototype(root)
    if (!registered.split(/\r?\n/).some(line => line === '- 源码摘要：' + info.sourceDigest)) {
      throw new Error('构建记录和已登记的原型不一致')
    }
    return { id: task.id, title: task.title, version: info.version, updatedAt: artifact.updatedAt ?? task.updatedAt,
      stale: Boolean(artifact.stale), root }
  }

  async function prototypeOptions(workspace, body, compare) {
    const index = loadIndex(workspace)
    const task = body.taskId ? findTask(index, body.taskId) : null
    const candidates = index.tasks.flatMap(item => {
      try {
        const { root, ...candidate } = prototypeCandidate(workspace, item)
        return [candidate]
      } catch { return [] }
    }).sort((a, b) => Number(b.id === task?.id) - Number(a.id === task?.id) ||
      String(b.updatedAt).localeCompare(String(a.updatedAt)))
    if (!compare) return { candidates, fork: Boolean(task && existsSync(join(taskDir(workspace, task.id, false), 'ux-proto-g'))) }
    const upstream = prototypeUpstream(workspace, task)
    const input = { text: String(body.text ?? '').slice(0, 4000),
      files: (Array.isArray(body.files) ? body.files : []).slice(0, 8).map(file => String(file).slice(0, 180)),
      excerpt: String(body.excerpt ?? '').slice(0, 3000),
      pageSpec: upstream?.content.toString('utf8').slice(0, 4500) }
    // Compare a batch of recent candidates. The full list remains available for manual selection.
    const examples = candidates.slice(0, 8).map(item => {
      const history = findTask(index, item.id)
      let pageSpec
      try { pageSpec = prototypeUpstream(workspace, history)?.content.toString('utf8').slice(0, 1500) } catch {}
      return { id: item.id, title: item.title, pageSpec }
    })
    return { recommendations: examples.length ? await rankPrototypes(ctx, input, examples) : [] }
  }

  function startPrototype(workspace, body) {
    return serialize(workspace.id + ':prototype', async () => {
      const choice = body.prototype
      if (!['new', 'reuse'].includes(choice?.mode)) throw new Error('请先确认原型的起点')
      let index = loadIndex(workspace)
      const original = body.taskId ? findTask(index, body.taskId) : null
      const sessionId = String(original?.sessionId ?? body.sessionId ?? '')
      if (original ? original.status !== 'active' : !sessionPattern.test(sessionId) ||
          !await sessionBelongs(workspace, sessionId)) throw new Error('请使用当前工作区的有效会话和进行中任务')
      if (!original) index = loadIndex(workspace)
      const upstream = prototypeUpstream(workspace, original)
      if (!upstream && !String(body.text ?? '').trim() && !body.fileName) throw new Error('请先提供本轮页面需求')
      const candidate = choice.mode === 'reuse'
        ? prototypeCandidate(workspace, findTask(index, choice.sourceId)) : null
      if (candidate && candidate.version !== choice.version) throw new Error('历史原型已更新，请重新选择')
      const now = new Date().toISOString()
      let task = original
      let allocated = index.next
      const fresh = !original || existsSync(join(taskDir(workspace, original.id, false), 'ux-proto-g'))
      if (fresh) {
        const date = now.slice(0, 10).replace(/-/g, '')
        let id
        do { id = `T-${date}-${String(allocated++).padStart(2, '0')}` }
        while (existsSync(join(baseDir(workspace, false), id)))
        task = { id, title: titleFromInput({ ...body, title: original?.title }, id), titleSource: 'input',
          status: 'active', sessionId, segments: [{ startSeq: seqOf(sessionId), endSeq: null }],
          createdAt: now, skills: [] }
      }
      const dir = taskDir(workspace, task.id, true)
      const target = join(dir, 'ux-proto-g')
      try {
        if (candidate) await preparePrototype(candidate.root, target, candidate.version)
        index = loadIndex(workspace)
        if (original) {
          const live = findTask(index, original.id)
          if (live.round?.id !== original.round?.id || live.status !== 'active' ||
              prototypeUpstream(workspace, live)?.entry.sha256 !== upstream?.entry.sha256) {
            throw new Error('任务或上游页面规格已变化，请重新确认')
          }
          if (!fresh) task = live
        }
        if (fresh) {
          saveManifest(workspace, task.id, emptyManifest(workspace.id, task.id, sessionId))
          task.segments[0].startSeq = seqOf(sessionId)
          pauseOthers(workspace, index, '')
          index.tasks.push(task)
          index.next = Math.max(index.next, allocated)
        }
        task.lastSkill = 'ux-proto-g'
        task.skills = [...new Set([...(task.skills ?? []), task.lastSkill])]
        task.updatedAt = new Date().toISOString()
        task.round = { id: randomUUID(), skill: task.lastSkill, startedAt: Date.now(), prototype: {
          mode: choice.mode, sourceId: candidate?.id,
          upstream: upstream && { taskId: upstream.taskId, sha256: upstream.entry.sha256 },
        } }
        saveIndex(workspace, index)
        return { task: summary(task), prompt: promptFor(task, task.lastSkill, body.text, upstream ? [upstream.entry] : []) }
      } catch (error) {
        if (candidate && existsSync(target)) renameSync(target, join(dir, '.prototype-preparation-failed-' + randomUUID()))
        throw error
      }
    })
  }

  async function changeTask(workspace, body, action) {
    const index = loadIndex(workspace)
    const task = findTask(index, String(body.taskId ?? ''))
    const now = new Date().toISOString()
    if (action === 'pause') {
      const last = task.segments?.[task.segments.length - 1]
      if (last && last.endSeq === null) last.endSeq = seqOf(task.sessionId)
      task.status = 'paused'
    } else if (action === 'complete') {
      const last = task.segments?.[task.segments.length - 1]
      if (last && last.endSeq === null) last.endSeq = seqOf(task.sessionId)
      task.status = 'completed'
    } else if (action === 'resume') {
      pauseOthers(workspace, index, task.id)
      task.segments = Array.isArray(task.segments) ? task.segments : []
      task.segments.push({ startSeq: seqOf(task.sessionId), endSeq: null })
      task.status = 'active'
    } else if (action === 'rename') {
      const title = String(body.title ?? '').trim().slice(0, 80)
      if (!title) throw new Error('任务名不能为空')
      task.title = title
      task.titleSource = 'manual'
    }
    task.updatedAt = now
    saveIndex(workspace, index)
    return summary(task)
  }

  async function promptTask(workspace, body) {
    const index = loadIndex(workspace)
    const task = findTask(index, String(body.taskId ?? ''))
    if (task.status !== 'active') throw new Error('任务当前不是进行中，请先恢复')
    const skill = normalizeSkillId(String(body.skill ?? ''))
    if (!knownSkills.has(skill)) throw new Error('请选择有效的 Skill')
    const manifest = loadManifest(workspace, task.id)
    const done = completedFor(manifest)
    if (skill === 'ux-proto-g') return startPrototype(workspace, body)
    const upstream = (catalog.reads?.(skill) ?? []).filter(id => done.includes(id)).map(id => {
      const entry = manifest.skills[id]
      readArtifact(workspace, task.id, entry)
      return entry
    })
    task.skills = [...new Set((Array.isArray(task.skills) ? task.skills : []).map(normalizeSkillId))]
    if (!task.skills.includes(skill)) task.skills.push(skill)
    task.lastSkill = skill
    task.round = { id: randomUUID(), skill, startedAt: Date.now() }
    task.updatedAt = new Date().toISOString()
    saveIndex(workspace, index)
    return { prompt: promptFor(task, skill, body.text, upstream) }
  }

  async function updateArtifact(workspace, body) {
    const index = loadIndex(workspace)
    const task = findTask(index, String(body.taskId ?? ''))
    if (task.status !== 'active') throw Object.assign(new Error('任务不是进行中，不能编辑产物'), { status: 400 })
    const manifest = loadManifest(workspace, task.id)
    const key = String(body.artifactKey ?? '')
    const entry = manifest.skills[key]
    if (!entry) throw Object.assign(new Error('找不到该产物'), { status: 404 })
    if (!artifactEditable(task, manifest, key, entry)) {
      throw Object.assign(new Error('该产物当前不可编辑'), { status: 400 })
    }
    if (!body.baseSha || body.baseSha !== entry.sha256) {
      throw Object.assign(new Error('产物已被更新，请重新加载后再保存'), { status: 409 })
    }
    const skill = normalizeSkillId(entry.skill ?? key)
    validateMarkdown(skill, body.markdown)
    const review = skill === 'prd-review' ? classifyPrdReview(body.markdown) : null
    if (entry.artifactKind === 'review-record' && review?.kind !== 'review-record') {
      throw Object.assign(new Error('审核记录必须保持「PRD 审核记录」格式'), { status: 400 })
    }
    const bytes = Buffer.from(body.markdown)
    if (!bytes.length || bytes.length > limit) throw new Error('产物为空或超过 320 KB')
    const file = taskPath(workspace, task.id, key)
    atomicWrite(taskDir(workspace, task.id, true), key + '.md', bytes)
    const now = new Date().toISOString()
    manifest.skills[key] = {
      ...entry,
      sha256: digest(bytes),
      updatedAt: now,
      origin: 'user',
      editedAt: now,
      manualLock: true,
      reviewStatus: review?.status ?? entry.reviewStatus ?? '',
      path: relative(workspace.path, file).split(sep).join('/'),
      stale: false,
      staleSince: null,
    }
    saveManifest(workspace, task.id, manifest)
    task.skills = [...new Set([...(task.skills ?? []).map(normalizeSkillId), skill])]
    task.lastSkill = skill
    task.updatedAt = now
    saveIndex(workspace, index)
    return { artifact: artifactMeta(workspace, task, manifest, key, manifest.skills[key]), next: nextForTask(task, manifest) }
  }

  async function message(workspace, body) {
    const index = loadIndex(workspace)
    const task = findTask(index, String(body.taskId ?? ''))
    if (task.status !== 'active') throw new Error('任务不是进行中，不能发送消息')
    const key = String(body.artifactKey ?? '')
    const manifest = loadManifest(workspace, task.id)
    const skill = normalizeSkillId(manifest.skills[key]?.skill ?? task.lastSkill)
    if (skill === 'ux-proto-g') return startPrototype(workspace, body)
    if (key) {
      const entry = manifest.skills[key]
      if (entry?.manualLock) {
        entry.manualLock = false
        saveManifest(workspace, task.id, manifest)
      }
    }
    task.round = { id: randomUUID(), skill, startedAt: Date.now() }
    task.lastSkill = skill
    task.updatedAt = new Date().toISOString()
    saveIndex(workspace, index)
    return { prompt: promptFor(task, skill, body.text) }
  }

  async function confirmArtifact(workspace, body) {
    return serialize(workspace.id + ':' + body.taskId, () => {
      const task = findTask(loadIndex(workspace), String(body.taskId ?? ''))
      const manifest = loadManifest(workspace, task.id)
      const entry = manifest.skills[body.artifactKey]
      if (task.status !== 'active' || !confirmationSkills.has(entry?.skill) || entry.stale ||
          entry.reviewStatus !== 'ready_for_confirmation' || entry.sha256 !== body.baseSha) {
        throw Object.assign(new Error('产物状态已变更，请重新打开后再确认'), { status: 409 })
      }
      readArtifact(workspace, task.id, entry)
      entry.reviewStatus = 'formal'
      entry.confirmedAt = new Date().toISOString()
      saveManifest(workspace, task.id, manifest)
      return { ok: true }
    })
  }

  async function submit({ taskId, skill, markdown, title, stage }, callerSessionId, signal) {
    skill = normalizeSkillId(skill)
    if (!callerSessionId) throw new Error('无法确认调用会话')
    if (!knownSkills.has(skill)) throw new Error('未知 Skill：' + skill)
    const active = activeSend(callerSessionId)
    const workspace = await workspaceForSession(callerSessionId)
    return serialize(workspace.id + ':' + taskId, () => {
      signal?.throwIfAborted()
      const index = loadIndex(workspace)
      const task = findTask(index, taskId)
      if (task.status !== 'active') throw new Error('任务不是进行中，不能登记产物')
      if (task.sessionId !== callerSessionId) throw new Error('产物必须由任务绑定的会话登记')
      const send = active && index.sends?.[active.requestId]
      if (send || task.managedByConversation) {
        if (send?.sessionId !== callerSessionId || send.binding?.taskId !== taskId ||
            send.binding.skill !== skill || send.binding.turnSeq !== active.turnSeq ||
            task.round?.id !== active.requestId) throw new Error('产物与当前有效需求轮次不一致')
        const live = activeSend(callerSessionId)
        if (live?.requestId !== active.requestId || live.turnSeq !== active.turnSeq) {
          throw new Error('该轮会话已结束或已切换')
        }
      }
      validateMarkdown(skill, markdown)
      const review = skill === 'prd-review' ? classifyPrdReview(markdown) : null
      const artifactKind = review?.kind === 'review-record' ? 'review-record' : review?.kind === 'baseline' ? 'baseline' : 'artifact'
      const artifactKey = artifactKind === 'review-record' ? 'prd-review-record' : skill
      const manifest = loadManifest(workspace, taskId)
      const previous = manifest.skills[artifactKey]
      if (previous?.manualLock) {
        throw new Error('该产物已被人工编辑，请先通过任务页底部输入框发送下一条消息，再继续')
      }
      const dir = taskDir(workspace, task.id, false)
      let file = taskPath(workspace, taskId, artifactKey)
      let bytes = Buffer.from(markdown)
      let format = 'markdown'
      if (skill === 'ux-proto-g') {
        if (task.round?.skill !== skill || (!task.round.prototype && !completedFor(manifest).includes('page-spec'))) {
          throw new Error('请在本任务的交互原型轮次登记构建结果')
        }
        if (!task.round.prototype) readArtifact(workspace, task.id, manifest.skills['page-spec'])
        const upstream = task.round.prototype?.upstream
        if (upstream) {
          const entry = loadManifest(workspace, upstream.taskId).skills['page-spec']
          if (!entry || entry.stale || entry.sha256 !== upstream.sha256) throw new Error('本轮上游页面规格已变化')
          readArtifact(workspace, upstream.taskId, entry)
        }
        const proofPath = 'ux-proto-g/.ux-proto/build-report.json'
        const proof = join(dir, proofPath)
        if (!existsSync(proof)) throw new Error('找不到本轮原型构建回执')
        contained(dir, realpathSync(proof))
        const info = lstatSync(proof)
        if (!info.isFile() || info.isSymbolicLink() || info.size > limit || info.mtimeMs < task.round.startedAt) {
          throw new Error('请先完成本轮原型构建，再登记产物')
        }
        const report = JSON.parse(readFileSync(proof, 'utf8'))
        if (report.schemaVersion !== 1 || !['normal', 'degraded'].includes(report.completionStatus) ||
            report.runtimePreview !== 'usable' || report.executionSafety !== 'verified' ||
            !/^sha256:[0-9a-f]{64}$/.test(report.sourceDigest) ||
            (report.completionStatus === 'normal' && report.staticPreview !== 'usable')) {
          throw new Error('原型构建回执未确认存在可用预览')
        }
        const list = items => items.length ? items.join('，') : '无'
        bytes = Buffer.from([
          '# 交互原型构建结果',
          '',
          '- 构建：' + report.completionStatus,
          '- 运行时／静态预览：' + report.runtimePreview + '／' + report.staticPreview,
          '- 执行安全：' + report.executionSafety,
          '- Pack 快照：' + (report.snapshotDigest ?? '无'),
          '- 源码摘要：' + report.sourceDigest,
          '- 已实例化资产：' + list(report.materializedAssets ?? []),
          '- 实际引用资产：' + list((report.observedReusableAssets ?? []).map(item => item.id)),
          '- 构建告警：' + list((report.warnings ?? []).map(item => JSON.stringify(item))),
          ...(report.error ? ['- 降级原因：' + report.error.message] : []),
          '- 运行时入口：`ux-proto-g/index.html`',
          ...(report.staticPreview === 'usable' ? ['- 静态入口：`ux-proto-g/index.static.html`'] : []),
          '- 构建回执：`' + proofPath + '`',
          '',
        ].join('\n'))
      }
      if (skill === 'solution-swimlane') {
        file = join(dir, swimlanePath)
        contained(dir, realpathSync(file))
        const info = lstatSync(file)
        if (!info.isFile() || info.size > 2_000_000) throw new Error('泳道图必须是 2 MB 以内的正式 HTML 文件')
        if (task.round?.startedAt && info.mtimeMs < task.round.startedAt) throw new Error('请先生成并校验本轮的泳道图')
        bytes = readFileSync(file)
        if (!/^<!doctype html>/i.test(bytes.toString('utf8').trimStart())) throw new Error('泳道图 HTML 格式无效')
        format = 'html'
      } else {
        if (!bytes.length || bytes.length > limit) throw new Error('产物为空或超过 320 KB')
        atomicWrite(dir, artifactKey + '.md', bytes)
      }
      const sha256 = digest(bytes)
      const reviewStatus = confirmationSkills.has(skill)
        ? stage === 'confirmation' ? 'ready_for_confirmation' : 'waiting_response'
        : review?.status ?? ''
      const baseline = manifest.skills['prd-review']
      const reopensBaseline = task.managedByConversation && artifactKey === 'prd-review-record' && baseline &&
        baseline.roundId !== task.round?.id
      const changed = !previous || previous.sha256 !== sha256 || previous.reviewStatus !== reviewStatus || reopensBaseline
      const now = new Date().toISOString()
      manifest.skills[artifactKey] = {
        skill,
        artifactKind,
        reviewStatus,
        format,
        roundId: task.round?.skill === skill ? task.round.id : null,
        origin: 'model',
        manualLock: false,
        editedAt: null,
        path: relative(workspace.path, file).split(sep).join('/'),
        sha256,
        title: title?.trim() || previous?.title || '',
        updatedAt: now,
        stale: false,
        staleSince: null,
      }
      if (changed) {
        const affected = new Set([artifactKey])
        if (reopensBaseline) {
          baseline.stale = true
          baseline.staleSince = now
        }
        for (const [id, entry] of Object.entries(manifest.skills)) {
          if (id !== artifactKey && entry.stale) affected.add(id)
        }
        let found = true
        while (found) {
          found = false
          for (const [id, entry] of Object.entries(manifest.skills)) {
            if (id === artifactKey || entry.stale) continue
            const reads = typeof catalog.reads === 'function' ? (catalog.reads(id) ?? []) : []
            if (reads.some(dep => affected.has(dep))) {
              entry.stale = true
              entry.staleSince = now
              affected.add(id)
              found = true
            }
          }
        }
      }
      saveManifest(workspace, taskId, manifest)
      task.skills = [...new Set([...(task.skills ?? []).map(normalizeSkillId), skill])]
      task.lastSkill = skill
      task.updatedAt = now
      saveIndex(workspace, index)
      return {
        registered: true,
        taskId,
        skill,
        artifactKind,
        reviewStatus,
        path: manifest.skills[artifactKey].path,
        stale: Object.entries(manifest.skills).filter(([, entry]) => entry.stale).map(([id]) => id),
        next: nextForTask(task, manifest),
      }
    })
  }

function sessionEvents(sessionId) {
    return ctx.sessions?.get?.(sessionId)?.snapshotEvents?.() ?? []
  }

  function activeSend(sessionId) {
    const events = sessionEvents(sessionId)
    let requestId, message
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i]
      if (event.type === 'turn/end') return null
      if (event.type === 'turn/start') return requestId ? { requestId, message, turnSeq: event.seq } : null
      if (!message && event.type === 'user/message' &&
          ['user', 'retry'].includes(event.data.source?.kind)) {
        message = event.data
        requestId = message.source.rpcId
      }
    }
    return null
  }

  async function prepareSend(workspace, body) {
    const { requestId, sessionId } = body
    if (!requestPattern.test(requestId ?? '') || !sessionPattern.test(sessionId ?? '') ||
        !await sessionBelongs(workspace, sessionId)) throw new Error('发送请求或会话无效')
    const index = loadIndex(workspace)
    index.sends ??= {}
    const previous = index.sends[requestId]
    if (previous) {
      if (previous.sessionId !== sessionId) throw new Error('发送请求已属于另一会话')
      return { instruction: previous.instruction }
    }
    const records = index.tasks.filter(task => task.sessionId === sessionId)
    const current = body.taskId ? records.find(task => task.id === body.taskId)
      : records.reduce((latest, task) => {
        if (!latest) return task
        const order = (task.round?.turnSeq ?? -1) - (latest.round?.turnSeq ?? -1)
        return order > 0 || (order === 0 && String(task.updatedAt) >= String(latest.updatedAt)) ? task : latest
      }, null)
    if (body.taskId && !current) throw new Error('所选需求不属于这个会话')
    const skill = normalizeSkillId(body.skill)
    if (skill && !knownSkills.has(skill)) throw new Error('所选 Skill 无效')
    const files = Array.isArray(body.files) ? body.files.filter(name => typeof name === 'string').slice(0, 40) : []
    const manifest = current && loadManifest(workspace, current.id)
    const taskContext = current ? {
      title: current.title, directory: 'spark-output/design-workbench/' + current.id,
      artifacts: artifactList(workspace, current, manifest).filter(item => !item.missing)
        .map(item => ({ path: manifest.skills[item.key].path, status: item.reviewStatus, stale: item.stale })),
      lastSkill: current.lastSkill,
    } : null
    const instruction = [
      '【设计工作台消息】先判断本条消息的需求归属。普通问答为 chat；同一需求的审核回复、补充、版本更新或下游交付为 continue；独立需求为 new。没有当前需求的设计请求必须为 new。',
      '依据目标、对象和范围判断。用户明确说继续或另起需求优先。比较附件实际内容，文件名与版本号仅作线索。归属有歧义但可独立执行时选 new。只读与该判断相关的材料。',
      '调用 bind_design_request，传入 decision。设计请求同时传入本轮 skill。先绑定，再写产物或运行原型构建。工具返回已登记材料、产物路径以及本轮登记要求。普通问答绑定为 chat 后直接回复。',
      '同需求新版 PRD 改变已确认规则时，先走 prd-review 更新正式基线，再承接下游。若业务仍待回复，请直接对话说明；仅归属无需用户确认。当前正在看的产物仅供参考。',
      '附件未经读取、无法判断时不要凭文件名归类。读取本条会话已附文件；如果当前确实无法取得正文，在普通对话中告知用户后等待可读材料。',
      body.prototype?.mode === 'reuse' ? '用户已选择历史原型作为新需求的底稿，本轮选 new。' : '',
      body.prototype?.mode === 'new' ? '用户已选择从空白开始，本轮选 new。' : '',
      '当前需求：' + JSON.stringify(taskContext),
      skill ? '用户明确选择本轮 Skill：' + skill : '按本轮目标选择已有 Skill。',
      body.artifactKey && manifest?.skills[body.artifactKey]
        ? '当前展示的产物：' + manifest.skills[body.artifactKey].path : '',
      '【用户消息】\n' + String(body.text ?? '').trim(),
    ].filter(Boolean).join('\n')
    index.sends[requestId] = {
      sessionId, taskId: current?.id ?? null, skill: skill || null, files,
      text: String(body.text ?? '').trim(), instruction,
      prototype: ['new', 'reuse'].includes(body.prototype?.mode) ? body.prototype : null,
    }
    saveIndex(workspace, index)
    return { instruction }
  }

  async function bindRequest({ decision, skill }, exec) {
    const sessionId = exec?.agent?.id
    const active = activeSend(sessionId)
    if (!active) throw new Error('找不到本轮工作台消息')
    const workspace = await workspaceForSession(sessionId)
    return serialize(workspace.id + ':bind:' + sessionId, async () => {
      exec?.signal?.throwIfAborted()
      let index = loadIndex(workspace)
      let send = index.sends?.[active.requestId]
      if (send?.sessionId !== sessionId) throw new Error('该消息不属于工作台')
      const previous = send.binding
      if (previous) return previous
      if (!['chat', 'new', 'continue'].includes(decision)) throw new Error('需求归属无效')
      if (decision === 'chat' && !send.skill) {
        send.binding = { decision, turnSeq: active.turnSeq }
        saveIndex(workspace, index)
        return send.binding
      }
      skill = send.skill || normalizeSkillId(skill)
      if (!knownSkills.has(skill)) throw new Error('请选择本轮设计工作使用的 Skill')
      const attachments = (active.message.content ?? []).filter(part => part.type === 'file' || part.type === 'image')
      if (attachments.length < send.files.length) throw new Error('本轮附件尚未完整交付')
      const prototypeChoice = skill === 'ux-proto-g' ? send.prototype : null
      const taskCandidate = decision === 'continue' && send.taskId && !prototypeChoice
        ? findTask(index, send.taskId) : null
      const now = new Date().toISOString()
      const isNew = !taskCandidate
      let task = taskCandidate
      if (isNew) {
        const date = now.slice(0, 10).replace(/-/g, '')
        let id
        do { id = 'T-' + date + '-' + String(index.next++).padStart(2, '0') }
        while (existsSync(join(baseDir(workspace, false), id)))
        const allocated = index.next
        task = { id, title: titleFromInput({ text: send.text, fileName: send.files[0] }, catalog.name(skill)), titleSource: 'input',
          sessionId, createdAt: now, skills: [], segments: [{ startSeq: active.turnSeq, endSeq: null }] }
        taskDir(workspace, id, true)
        const target = join(taskDir(workspace, id, false), 'ux-proto-g')
        if (prototypeChoice?.mode === 'reuse') {
          const candidate = prototypeCandidate(workspace, findTask(index, send.prototype.sourceId))
          await preparePrototype(candidate.root, target, send.prototype.version)
        }
        exec?.signal?.throwIfAborted()
        index = loadIndex(workspace)
        send = index.sends[active.requestId]
        index.next = Math.max(index.next, allocated)
        saveManifest(workspace, task.id, emptyManifest(workspace.id, task.id, sessionId))
        index.tasks.push(task)
      }
      const live = activeSend(sessionId)
      if (live?.requestId !== active.requestId || live.turnSeq !== active.turnSeq) {
        throw new Error('该轮会话已结束或已切换')
      }
      const manifest = loadManifest(workspace, task.id)
      if (task.round?.turnSeq >= active.turnSeq) throw new Error('该任务已进入更新的会话轮次')
      const upstreamIds = catalog.reads?.(skill) ?? []
      if (manifest.skills['prd-review']?.stale &&
          (upstreamIds.includes('prd-review') || upstreamIds.includes('page-spec'))) {
        throw new Error('当前需求基线已过期，请先完成 PRD 审核并更新基线')
      }
      const upstream = artifactList(workspace, task, manifest)
        .filter(item => !item.missing && !item.stale && upstreamIds.includes(item.key))
        .map(item => manifest.skills[item.key])
      const pageSpec = upstream.find(item => item.skill === 'page-spec')
      task.materials = [...(task.materials ?? []), { requestId: active.requestId, text: send.text, attachments }]
      const materials = (task.materials ?? []).flatMap(material => material.attachments.map(part => {
        const path = part.type === 'file' ? ctx.attachments?.fileHostPath?.(part.attachment)
          : ctx.attachments?.imageHostPath?.(part.attachment)
        return { requestId: material.requestId, attachment: part.attachment, ...(path ? { path } : {}) }
      }))
      task.status = 'active'
      task.managedByConversation = true
      task.skills = [...new Set([...(task.skills ?? []), skill])]
      task.lastSkill = skill
      task.updatedAt = now
      task.round = { id: active.requestId, skill, startedAt: Date.now(), turnSeq: active.turnSeq }
      if (skill === 'ux-proto-g') task.round.prototype = {
        sourceId: isNew ? send.prototype?.sourceId : undefined,
        upstream: pageSpec ? { taskId: task.id, sha256: pageSpec.sha256 } : null,
      }
      send.binding = { decision: isNew ? 'new' : 'continue', taskId: task.id, skill, turnSeq: active.turnSeq,
        instruction: promptFor(task, skill, '', upstream), materials }
      saveIndex(workspace, index)
      return send.binding
    })
  }

  function conversation(index, sessionId, requestId, taskId) {
    const replies = []
    let visible = false
    for (const event of sessionEvents(sessionId)) {
      if (event.type === 'turn/start' || event.type === 'turn/end') visible = false
      if (event.type === 'user/message' && ['user', 'retry'].includes(event.data.source?.kind)) {
        const id = event.data.source?.rpcId
        const send = index.sends?.[id]
        visible = Boolean(send?.sessionId === sessionId &&
          ((!requestId && !taskId) || id === requestId || (taskId && (send.binding?.taskId ?? send.taskId) === taskId)))
        if (visible) replies.push({ role: 'user', text: [send.text, ...send.files].filter(Boolean).join('\n') })
      }
      if (visible && event.type === 'assistant/message') {
        const text = (event.data.message ?? event.data).content?.filter(part => part.type === 'text').map(part => part.text).join('\n')
        if (text) replies.push({ role: 'assistant', text })
      }
    }
    return replies.slice(-24)
  }


  function publishArtifact(workspace, body) {
    if (!artifactSharing.enabled) throw sharingError(503, 'REVIEW_NOT_CONFIGURED', '尚未配置共享评审服务')
    if (Object.keys(body).sort().join(',') !== 'action,artifactKey,confirmed,expectedSha256,taskId,workspaceId' ||
      body.confirmed !== true || body.artifactKey !== 'page-spec' ||
      typeof body.taskId !== 'string' || typeof body.expectedSha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(body.expectedSha256)) {
      throw sharingError(400, 'INVALID_PUBLICATION', '只能确认发布当前的页面规格')
    }
    const task = findTask(loadIndex(workspace), body.taskId)
    const manifest = loadManifest(workspace, task.id)
    const entry = manifest.skills['page-spec']
    if (!entry || (entry.format ?? 'markdown') !== 'markdown' || !completedFor(manifest).includes('page-spec')) {
      throw sharingError(422, 'ARTIFACT_UNAVAILABLE', '页面规格尚不可发布')
    }
    if (entry.sha256 !== body.expectedSha256) {
      throw sharingError(409, 'ARTIFACT_CHANGED', '页面规格已更新，请查看新版后再确认')
    }
    let markdown
    try {
      const bytes = readArtifact(workspace, task.id, entry)
      if (bytes.length > limit) throw new Error('规格超过上限')
      markdown = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
      if (!Buffer.from(markdown, 'utf8').equals(bytes)) throw new Error('规格编码无效')
      validateMarkdown('page-spec', markdown)
    } catch {
      throw sharingError(422, 'ARTIFACT_UNAVAILABLE', '页面规格缺失、内容校验失败或超过大小上限')
    }
    const title = markdown.trim().split(/\r?\n/, 1)[0].slice(2).trim()
    if ([...title].length > 160) throw sharingError(422, 'ARTIFACT_UNAVAILABLE', '页面规格标题超过 160 个字符')
    return artifactSharing.publish({
      workspaceId: workspace.id, taskId: task.id, artifactKey: body.artifactKey,
      expectedSha256: body.expectedSha256, title, markdown,
    })
  }

  async function taskReview(workspace, body) {
    const shared = body.action === 'preview-shared-review' || body.action === 'publish-shared-review'
    if (shared ? !sharedReview.enabled : !artifactSharing.enabled) {
      throw sharingError(503, 'REVIEW_NOT_CONFIGURED', '尚未配置共享评审服务')
    }
    const publish = shared ? body.action === 'publish-shared-review' : body.action === 'publish-task-review'
    const fields = publish ? 'action,confirmed,expectedDigest,taskId,workspaceId' : 'action,taskId,workspaceId'
    if (Object.keys(body).sort().join(',') !== fields || typeof body.taskId !== 'string' ||
        (publish && (body.confirmed !== true || typeof body.expectedDigest !== 'string' ||
          !/^[0-9a-f]{64}$/.test(body.expectedDigest)))) {
      throw sharingError(400, 'INVALID_PUBLICATION', '请先确认任务评审清单')
    }
    const task = findTask(loadIndex(workspace), body.taskId)
    const manifest = loadManifest(workspace, task.id)
    const items = artifactList(workspace, task, manifest)
    const availableKeys = new Set(items.map(item => item.key))
    for (const [key, entry] of Object.entries(manifest.skills)) {
      if (!availableKeys.has(key)) items.push({ ...artifactMeta(workspace, task, manifest, key, entry), invalid: true })
    }
    const formal = new Set(completedFor(manifest))
    const included = []
    const excluded = []
    let blocked = !validReviewTitle(task.title)
    if (blocked) excluded.push({ key: '_task_title', title: '任务标题', reason: '标题为空或超过长度限制' })
    let total = 0
    for (const item of items) {
      const title = item.label
      const format = item.key === 'ux-proto-g' ? 'html' : item.format
      const exclude = reason => excluded.push({ key: item.key, title, reason })
      if (item.stale) { exclude('产物已过期'); continue }
      if (!formal.has(item.key)) { exclude('产物待确认或属于过程记录'); continue }
      if (item.missing) { exclude('产物文件缺失'); continue }
      if (item.format !== 'markdown' && !(item.key === 'solution-swimlane' && item.format === 'html')) {
        exclude('暂不支持该产物格式')
        continue
      }
      try {
        if (item.invalid) throw new Error('产物路径校验失败')
        if (!validReviewTitle(title)) throw new Error('产物名称为空或超过长度限制')
        const max = format === 'html' ? reviewLimits.htmlBytes : reviewLimits.textBytes
        const bytes = readArtifact(workspace, task.id, manifest.skills[item.key], max)
        let content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
        if (!content.trim() || !Buffer.from(content).equals(bytes)) throw new Error('产物为空或编码不正确')
        if (item.key === 'ux-proto-g') {
          const folder = directory(taskDir(workspace, task.id, false), ['ux-proto-g'], false)
          content = await exportReviewPrototype(folder, content, previewContentPolicy)
          if (publish) writeFileSync(join(folder, 'review.html'), content, 'utf8')
        }
        if (format === 'html') assertReviewHtml(content)
        const snapshot = Buffer.from(content)
        if (snapshot.length > max) throw new Error('产物超过评审大小上限')
        total += snapshot.length
        included.push({ key: item.key, title, format, source: item.sha256, sha256: digest(snapshot),
          ...(publish && { bytes: snapshot }) })
      } catch (error) {
        exclude(error.code === 'ENOENT' ? '所需文件缺失，请检查产物并重新构建' : error.message)
        blocked = true
      }
    }
    if (total > reviewLimits.taskBytes || included.length > reviewLimits.itemCount) {
      excluded.push({ key: '_task_limit', title: '任务评审', reason: '产物总大小或数量超过单次发布上限' })
      blocked = true
    }
    const snapshotDigest = digest(JSON.stringify([reviewExportVersion, task.title,
      included.map(({ key, title, format, source, sha256 }) => [key, title, format, source, sha256])]))
    const expectedDigest = digest(JSON.stringify([snapshotDigest, excluded]))
    if (!publish) return { title: task.title, items: included.map(({ key, title, format }) => ({ key, title, format })),
      excluded, blocked, digest: expectedDigest }
    const currentTask = findTask(loadIndex(workspace), task.id)
    if (body.expectedDigest !== expectedDigest ||
        JSON.stringify(loadManifest(workspace, task.id).skills) !== JSON.stringify(manifest.skills) ||
        currentTask.title !== task.title || JSON.stringify(currentTask.skills) !== JSON.stringify(task.skills)) {
      throw sharingError(409, 'ARTIFACT_CHANGED', '任务产物已变化，请查看清单后重新确认')
    }
    if (blocked || !included.length) throw sharingError(422, 'ARTIFACT_UNAVAILABLE', '请检查任务评审清单中的产物问题')
    if (shared) return sharedReview.publishTask({ taskId: task.id, title: task.title, items: included })
    return artifactSharing.publishTask({ workspaceId: workspace.id, taskId: task.id, snapshotDigest,
      title: task.title, items: included })
  }

  async function fetch(request) {
    const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
    const url = new URL(request.url)
    try {
      if (request.method === 'GET' && !url.searchParams.has('workspace')) {
        return json({
          workspaces: registry.list().map(({ id, title, path }) => ({ id, title, path })),
          catalog: catalog.list(),
          reviewSharingEnabled: artifactSharing.enabled,
          sharedReviewEnabled: sharedReview.enabled,
          sharedReviewConfigured: sharedReview.configured,
          sharedReviewBaseUrl: sharedReview.baseUrl,
          pluginVersion,
        })
      }
      let body
      if (request.method === 'POST') {
        if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return json({ error: '请求格式无效' }, 415)
        body = await request.json()
      }
      const workspace = registry.get(body?.workspaceId ?? url.searchParams.get('workspace'))
      if (!workspace) throw new Error('请选择已在 Harness 登记的工作区')
      if (request.method === 'POST') {
        if (body.action === 'publish-artifact') return json(await publishArtifact(workspace, body))
        if (body.action === 'preview-task-review' || body.action === 'publish-task-review' ||
            body.action === 'preview-shared-review' || body.action === 'publish-shared-review') {
          return json(await taskReview(workspace, body))
        }
        if (body.action === 'list-shared-reviews') return json({ reviews: await sharedReview.list() })
        if (body.action === 'assistant-spike' || body.action === 'ask-shared-review') return json(await runAssistantSpike(ctx, workspace, sharedReview, body))
        if (body.action === 'save-shared-code') {
          const code = String(body.code ?? '').trim()
          const reviews = await sharedReview.list(code)
          await sharedReview.saveCode(code)
          return json({ reviews, configured: true })
        }
        if (body.action === 'shared-review-detail') return json(await sharedReview.detail(String(body.reviewId ?? '')))
        if (body.action === 'revoke-shared-review') return json(await sharedReview.revoke(String(body.reviewId ?? '')))
        if (body.action === 'shared-review-comments') return json({ threads: await sharedReview.comments(String(body.reviewId ?? '')) })
        if (body.action === 'add-shared-review-comment') {
          return json(await sharedReview.comment(String(body.reviewId ?? ''), { body: String(body.body ?? ''), threadId: body.threadId }))
        }
        if (body.action === 'list-artifact-shares') return json({ shares: await artifactSharing.list() })
        if (body.action === 'revoke-artifact-share') return json(await artifactSharing.revoke(body.shareId))
        if (body.action === 'prepare-send') return json(await prepareSend(workspace, body))
        if (body.action === 'prototype-options' || body.action === 'prototype-compare') {
          return json(await prototypeOptions(workspace, body, body.action === 'prototype-compare'))
        }
        if (body.action === 'create-session') return json({ sessionId: await createSession(workspace) })
        if (body.action === 'create-task') return json(await createTask(workspace, body))
        if (body.action === 'prompt') return json(await promptTask(workspace, body))
        if (body.action === 'update-artifact') return json(await updateArtifact(workspace, body))
        if (body.action === 'confirm-artifact') return json(await confirmArtifact(workspace, body))
        if (body.action === 'open-prototype') return json(await openPrototype(workspace, String(body.taskId ?? '')))
        if (body.action === 'message') return json(await message(workspace, body))
        if (['pause', 'complete', 'resume', 'rename'].includes(body.action)) {
          return json({ task: await changeTask(workspace, body, body.action) })
        }
        throw new Error('未知操作')
      }
      if (url.searchParams.has('conversation')) {
        const sessionId = url.searchParams.get('conversation')
        if (!await sessionBelongs(workspace, sessionId)) throw new Error('会话不属于当前工作区')
        const index = loadIndex(workspace)
        const requestId = url.searchParams.get('request')
        const send = requestId && index.sends?.[requestId]
        const taskId = url.searchParams.get('conversationTask')
        const binding = send?.sessionId === sessionId ? send.binding : null
        return json({ binding: binding ? { taskId: binding.taskId ?? null } : null,
          messages: conversation(index, sessionId, requestId, binding?.taskId ?? taskId) })
      }
      if (url.searchParams.has('latest')) {
        const tasks = loadIndex(workspace).tasks
        const dir = baseDir(workspace, false)
        const task = tasks.reduce((latest, item) => {
          if (latest && String(item.createdAt) < String(latest.createdAt)) return latest
          return taskPathExists(dir, item.id) ? item : latest
        }, null)
        return json(task ? taskDetail(workspace, task, loadManifest(workspace, task.id)) : null)
      }
      const taskId = url.searchParams.get('task') ?? ''
      if (taskId) {
        const index = loadIndex(workspace)
        const task = findTask(index, taskId)
        const manifest = loadManifest(workspace, taskId)
        if (url.searchParams.has('artifact') || url.searchParams.has('skill')) {
          const requestedKey = url.searchParams.get('artifact') ?? normalizeSkillId(url.searchParams.get('skill'))
          const entry = manifest.skills[requestedKey]
          if (!entry) throw new Error('该产物尚未登记')
          let bytes
          try { bytes = readArtifact(workspace, taskId, entry) } catch (error) {
            if (error.code === 'ENOENT') return json({ error: '文件缺失' }, 404)
            throw error
          }
          return json({ content: bytes.toString('utf8'), artifact: artifactMeta(workspace, task, manifest, requestedKey, entry) })
        }
        return json(taskDetail(workspace, task, manifest))
      }
      return json({ sessions: await listSessions(workspace), tasks: loadIndex(workspace, true).tasks.map(summary) })
    } catch (error) {
      return json({ error: error?.message || '工作台请求失败', ...(error?.code && { code: error.code }) }, error?.status || 400)
    }
  }

  return { fetch, submit, bindRequest, dispose() {} }
}

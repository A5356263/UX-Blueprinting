import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

export const shareTokenPattern = /^[A-Za-z0-9_-]{43}$/
export const publicationIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const roomPermissions = ['*:read', 'comments:write']
const reviewErrorTag = Symbol.for('dsh.artifact-review.error.v0')

export class ReviewError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
    this[reviewErrorTag] = true
  }
}

export function isReviewError(error) {
  return error?.[reviewErrorTag] === true
}

export function validatePublication(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
    Object.keys(input).sort().join(',') !== 'markdown,title,versionKey' ||
    typeof input.versionKey !== 'string' || !/^[a-f0-9]{64}$/.test(input.versionKey) ||
    typeof input.title !== 'string' || !input.title.trim() || [...input.title].length > 160 ||
    typeof input.markdown !== 'string' || !input.markdown.trim()) {
    throw new ReviewError(400, 'INVALID_PUBLICATION')
  }
  if (Buffer.byteLength(input.markdown, 'utf8') > 320_000) {
    throw new ReviewError(413, 'PUBLICATION_TOO_LARGE')
  }
  const heading = input.markdown.trim().split(/\r?\n/, 1)[0].match(/^# (页面生成规格[：:]\s*\S.*)$/)
  if (!heading || heading[1].trim() !== input.title) {
    throw new ReviewError(400, 'INVALID_PUBLICATION')
  }
  return input
}

export function openPublications(path) {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  db.exec(`
    CREATE TABLE IF NOT EXISTS publications (
      id TEXT PRIMARY KEY,
      version_key TEXT UNIQUE NOT NULL,
      payload_hash TEXT NOT NULL,
      title TEXT NOT NULL,
      markdown TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      room_id TEXT UNIQUE NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('pending', 'active', 'revoking', 'revoked')),
      created_at TEXT NOT NULL,
      published_at TEXT,
      revoked_at TEXT
    )
  `)
  db.exec('BEGIN IMMEDIATE')
  try {
    if (!db.prepare('PRAGMA table_info(publications)').all().some(column => column.name === 'kind')) {
      db.exec("ALTER TABLE publications ADD COLUMN kind TEXT NOT NULL DEFAULT 'artifact' CHECK(kind IN ('artifact', 'task'))")
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS task_review_content (
        id TEXT PRIMARY KEY,
        publication_id TEXT NOT NULL REFERENCES publications(id),
        position INTEGER NOT NULL,
        title TEXT NOT NULL,
        format TEXT NOT NULL CHECK(format IN ('markdown', 'html')),
        content BLOB NOT NULL,
        UNIQUE(publication_id, position)
      )
    `)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    db.close()
    throw error
  }
  const insert = db.prepare(`
    INSERT INTO publications
    (id, version_key, payload_hash, title, markdown, token, room_id, state, created_at, kind)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    ON CONFLICT(version_key) DO NOTHING
  `)
  const byVersion = db.prepare('SELECT * FROM publications WHERE version_key = ?')
  const byId = db.prepare('SELECT * FROM publications WHERE id = ?')
  const current = db.prepare(`SELECT * FROM publications WHERE token = ? AND state = 'active'`)
  const activate = db.prepare(`
    UPDATE publications SET state = 'active', published_at = ? WHERE id = ? AND state = 'pending'
  `)
  const startRevoke = db.prepare(`
    UPDATE publications SET state = 'revoking' WHERE id = ? AND state IN ('active', 'pending')
  `)
  const finishRevoke = db.prepare(`
    UPDATE publications SET state = 'revoked', revoked_at = ? WHERE id = ? AND state = 'revoking'
  `)
  const list = db.prepare(`
    SELECT id, token, state, title, created_at, published_at, revoked_at, kind
    FROM publications ORDER BY created_at DESC, id DESC
  `)
  const insertContent = db.prepare(`
    INSERT INTO task_review_content (id, publication_id, position, title, format, content) VALUES (?, ?, ?, ?, ?, ?)
  `)
  const listContent = db.prepare(`
    SELECT id, title, format FROM task_review_content WHERE publication_id = ? ORDER BY position
  `)
  const readContent = db.prepare('SELECT format, content FROM task_review_content WHERE publication_id = ? AND id = ?')
  const describeContent = db.prepare('SELECT format FROM task_review_content WHERE publication_id = ? AND id = ?')

  function createRecord(id, versionKey, title, markdown, payloadHash, kind) {
    return insert.run(id, versionKey, payloadHash, title, markdown, randomBytes(32).toString('base64url'),
      'uxbp-review-' + id, new Date().toISOString(), kind)
  }

  return {
    reserve({ versionKey, title, markdown }, payloadHash) {
      createRecord(randomUUID(), versionKey, title, markdown, payloadHash, 'artifact')
      return byVersion.get(versionKey)
    },
    reserveTask({ versionKey, title, items }, payloadHash) {
      const id = randomUUID()
      db.exec('BEGIN IMMEDIATE')
      try {
        if (createRecord(id, versionKey, title, '', payloadHash, 'task').changes) {
          for (const [position, item] of items.entries()) {
            insertContent.run(randomUUID(), id, position, item.title, item.format, item.bytes)
          }
        }
        const record = byVersion.get(versionKey)
        db.exec('COMMIT')
        return record
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    byId: id => byId.get(id),
    current: token => current.get(token),
    list: () => list.all(),
    listContent: publicationId => listContent.all(publicationId).map(({ id, title, format }) => ({ id, title, format })),
    readContent: (publicationId, id, metadataOnly) => (metadataOnly ? describeContent : readContent).get(publicationId, id),
    activate: id => activate.run(new Date().toISOString(), id),
    startRevoke: id => startRevoke.run(id),
    finishRevoke: id => finishRevoke.run(new Date().toISOString(), id),
    close: () => db.close(),
  }
}

export function createReviewService(store, rooms, origin) {
  const tasks = new Map()
  const group = record => 'review-' + record.id.replaceAll('-', '')
  const purpose = record => record.kind === 'task' ? 'uxbp-task-review' : 'uxbp-artifact-review-v0'

  function serialize(id, callback) {
    const pending = (tasks.get(id) ?? Promise.resolve()).then(callback)
    const next = pending.catch(() => {})
    tasks.set(id, next)
    return pending.finally(() => {
      if (tasks.get(id) === next) tasks.delete(id)
    })
  }

  function summary(record) {
    return {
      id: record.id,
      ...(record.kind === 'task' && { kind: 'task' }),
      title: record.title,
      state: record.state,
      createdAt: record.created_at,
      publishedAt: record.published_at,
      revokedAt: record.revoked_at,
      url: record.state === 'active' ? new URL('/r/' + record.token, origin).href : null,
    }
  }

  function active(token) {
    const record = typeof token === 'string' && shareTokenPattern.test(token) && store.current(token)
    if (!record) throw new ReviewError(404, 'REVIEW_NOT_FOUND')
    return record
  }

  async function provider(operation) {
    try {
      return await operation()
    } catch {
      throw new ReviewError(503, 'COMMENTS_UNAVAILABLE')
    }
  }

  function checkRoom(room, record, requiredPerms) {
    const groups = room.groupsAccesses ?? {}
    const actual = groups[group(record)] ?? []
    if (room.id !== record.room_id || room.metadata?.publicationId !== record.id ||
      room.metadata?.purpose !== purpose(record) || (room.defaultAccesses ?? []).length ||
      Object.keys(groups).some(id => id !== group(record)) ||
      Object.keys(room.usersAccesses ?? {}).length ||
      (requiredPerms && (actual.length !== requiredPerms.length || !requiredPerms.every(p => actual.includes(p))))) {
      throw new ReviewError(503, 'ROOM_CONFIGURATION_MISMATCH')
    }
  }

  async function activate(initial, hash) {
    if (initial.payload_hash !== hash) throw new ReviewError(409, 'VERSION_MISMATCH')
    return serialize(initial.id, async () => {
      const record = store.byId(initial.id)
      if (record.state === 'active') return { status: 200, share: summary(record) }
      if (record.state !== 'pending') throw new ReviewError(409, 'SHARE_REVOKED')
      const room = await provider(() => rooms.ensure(record.room_id, {
        defaultAccesses: [],
        usersAccesses: {},
        groupsAccesses: { [group(record)]: roomPermissions },
        metadata: { publicationId: record.id, purpose: purpose(record) },
      }))
      checkRoom(room, record, roomPermissions)
      store.activate(record.id)
      const published = store.byId(record.id)
      if (published.state !== 'active') throw new ReviewError(409, 'SHARE_REVOKED')
      return { status: 201, share: summary(published) }
    })
  }

  return {
    async publish(payload) {
      const input = validatePublication(payload)
      const hash = createHash('sha256').update(JSON.stringify([input.title, input.markdown])).digest('hex')
      return activate(store.reserve(input, hash), hash)
    },
    async publishTask(input) {
      const hash = createHash('sha256').update(JSON.stringify(['task', input.title,
        input.items.map(({ title, format, sha256 }) => [title, format, sha256])])).digest('hex')
      return activate(store.reserveTask(input, hash), hash)
    },

    list() {
      return { shares: store.list().map(summary) }
    },

    async revoke(id) {
      if (typeof id !== 'string' || !publicationIdPattern.test(id)) throw new ReviewError(404, 'REVIEW_NOT_FOUND')
      return serialize(id, async () => {
        const record = store.byId(id)
        if (!record) throw new ReviewError(404, 'REVIEW_NOT_FOUND')
        if (record.state === 'revoked') return summary(record)
        store.startRevoke(id)
        const room = await provider(() => rooms.find(record.room_id))
        if (room) {
          checkRoom(room, record)
          if (room.groupsAccesses?.[group(record)]) {
            const updated = await provider(() => rooms.removeGroup(record.room_id, group(record)))
            if (updated) checkRoom(updated, record, [])
          }
        }
        store.finishRevoke(id)
        return summary(store.byId(id))
      })
    },

    read(token) {
      const record = active(token)
      if (record.kind === 'task') {
        return { kind: 'task', title: record.title, items: store.listContent(record.id),
          publishedAt: record.published_at, roomId: record.room_id }
      }
      return { title: record.title, markdown: record.markdown, publishedAt: record.published_at, roomId: record.room_id }
    },

    readContent(token, id, metadataOnly) {
      const record = active(token)
      const result = record.kind === 'task' && publicationIdPattern.test(id) && store.readContent(record.id, id, metadataOnly)
      if (!result) throw new ReviewError(404, 'REVIEW_NOT_FOUND')
      return result
    },

    async authorize(token, roomId, visitor) {
      const record = active(token)
      if (roomId !== record.room_id) throw new ReviewError(403, 'WRONG_ROOM')
      const result = await provider(() => rooms.identify(visitor, group(record)))
      active(token)
      if (typeof result.token !== 'string') throw new ReviewError(503, 'COMMENTS_UNAVAILABLE')
      return { token: result.token }
    },
  }
}

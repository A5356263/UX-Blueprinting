import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { computeBuildArtifactDigest, computeBuildSourceDigest } from '../.agents/skills/ux-proto-g/assets/core/build-workspace.mjs'
import { exportReviewPrototype } from '../.agents/skills/ux-proto-g/assets/core/review-export.mjs'
import { assertReviewHtml, previewContentPolicy } from '../apps/artifact-review/lib/task-contract.mjs'

test('exports an independent interactive HTML and rejects changed or remote inputs', async t => {
  const root = await mkdtemp(join(tmpdir(), 'uxbp-review-export-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const index = await readFile(new URL('../.agents/skills/ux-proto-g/assets/workspace-template/index.html', import.meta.url))
  const script = 'const image = "./image-12345.png"; document.querySelector("#root").dataset.image = image;\n//# sourceMappingURL=page.bundle.js.map'
  const files = {
    'index.html': index, 'page.tsx': 'export default function Page() { return null }',
    'page.bundle.js': script, 'page.bundle.js.map': '{"version":3}',
    'styles.css': '.hero { background-image: url("./image-12345.png") }',
    'page.bundle.css': '.hero { color: red }', 'antd.css': '', 'alias-vars.css': '', 'index.static.html': '<!doctype html>',
    'image-12345.png': Buffer.from('export-fixture'),
  }
  await mkdir(join(root, '.ux-proto'))
  await Promise.all(Object.entries(files).map(([name, value]) => writeFile(join(root, name), value)))
  async function register() {
    const source = await computeBuildSourceDigest(root)
    const artifacts = await computeBuildArtifactDigest(root)
    await writeFile(join(root, '.ux-proto', 'build-report.json'), JSON.stringify({
      schemaVersion: 1, completionStatus: 'normal', executionSafety: 'verified', runtimePreview: 'usable',
      sourceDigest: source.sourceDigest, artifactDigest: artifacts.artifactDigest, artifacts: artifacts.artifacts,
    }))
    return '- 源码摘要：' + source.sourceDigest
  }

  const registration = await register()
  const html = await exportReviewPrototype(root, registration, previewContentPolicy)
  assertReviewHtml(html)
  const encoded = /src="data:text\/javascript;base64,([^"]+)"/.exec(html)?.[1]
  assert.ok(encoded)
  const decoded = Buffer.from(encoded, 'base64').toString()
  assert.match(decoded, /data:image\/png;base64,ZXhwb3J0LWZpeHR1cmU=/)
  assert.match(html, /background-image: url\("data:image\/png;base64,ZXhwb3J0LWZpeHR1cmU="\)/)
  assert.doesNotMatch(decoded, /sourceMappingURL/)
  assert.deepEqual(await readFile(join(root, 'index.html')), index)

  await writeFile(join(root, 'page.bundle.js'), script + '\n// stale bundle')
  await assert.rejects(exportReviewPrototype(root, registration, previewContentPolicy), /构建已过期/)
  await writeFile(join(root, 'page.tsx'), 'export default function Page() { return <img src="https://example.test/hero.png" /> }')
  await assert.rejects(exportReviewPrototype(root, await register(), previewContentPolicy), /无法离线加载原型资源/)
})

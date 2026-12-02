import { lstat, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import { assessBuildCurrentness, computeBuildArtifactDigest, computeBuildSourceDigest } from './build-workspace.mjs'

export const reviewExportVersion = 1

const types = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif', ico: 'image/x-icon',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
}
const urlMime = /^data:(?:image\/|font\/)/i
const cssNames = ['antd.css', 'alias-vars.css', 'styles.css', 'page.bundle.css']
const decode = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes)

async function readRegular(root, relative) {
  const parts = relative.split('/')
  if (parts.some(part => !part || part === '.' || part === '..' || /[\\:%?#\x00-\x1f]/.test(part))) {
    throw new Error('无效的原型资源路径：' + relative)
  }
  let file = root
  for (const [index, part] of parts.entries()) {
    file = join(file, part)
    const stat = await lstat(file)
    if (index < parts.length - 1 ? !stat.isDirectory() : !stat.isFile() || stat.size > 32 * 1024 * 1024) {
      throw new Error('原型资源不可读取或超限：' + relative)
    }
  }
  return readFile(file)
}

function assetPath(base, value) {
  const relative = posix.normalize(posix.join(posix.dirname(base), value))
  if (value.startsWith('/') || /^[a-z][a-z\d+.-]*:/i.test(value) ||
      relative === '..' || relative.startsWith('../') || /[\\:%?#]/.test(relative)) {
    throw new Error('无法离线加载原型资源：' + value.slice(0, 140))
  }
  return relative
}

async function replaceAsync(source, pattern, replacement) {
  let cursor = 0
  const output = []
  for (const match of source.matchAll(pattern)) {
    output.push(source.slice(cursor, match.index), await replacement(match))
    cursor = match.index + match[0].length
  }
  output.push(source.slice(cursor))
  return output.join('')
}

function checkSourceReferences(source, name, references) {
  if (/\b(?:fetch|WebSocket|EventSource)\s*\(|\bnew\s+XMLHttpRequest\b/.test(source)) {
    throw new Error('页面原型使用网络接口，请改用本地演示数据：' + name)
  }
  for (const match of source.matchAll(/\b(src|poster|href)\s*(?:=\s*(?:\{\s*)?|:\s*)(["'])([^"'\r\n]+)\2/g)) {
    const value = match[3]
    if (value.startsWith('#') || urlMime.test(value)) continue
    if (match[1] === 'href' || !(posix.extname(value).slice(1).toLowerCase() in types)) {
      throw new Error('页面原型含无法离线运行的引用：' + name)
    }
    assetPath('page.bundle.js', value)
    references.add(value)
  }
}

export async function exportReviewPrototype(root, registered, contentPolicy) {
  if (!(await lstat(root)).isDirectory()) throw new Error('页面原型目录无效')
  const read = name => readRegular(root, name)
  const report = JSON.parse(decode(await read('.ux-proto/build-report.json')))
  if (report.schemaVersion !== 1 || !['normal', 'degraded'].includes(report.completionStatus) ||
      report.executionSafety !== 'verified' || report.runtimePreview !== 'usable' ||
      !/^sha256:[0-9a-f]{64}$/.test(report.sourceDigest) ||
      !registered.split(/\r?\n/).includes('- 源码摘要：' + report.sourceDigest)) {
    throw new Error('页面原型与登记版本不一致，请重新构建并登记')
  }

  // Preserve the exact bytes validated by the build receipt for export.
  const files = new Map()
  const references = new Set()
  const capture = async name => {
    const bytes = await read(name)
    if (['index.html', ...cssNames, 'page.bundle.js'].includes(name)) files.set(name, bytes)
    if (/^(?:page\.tsx$|page-assets\/|[^/]+\.[jt]sx?$)/i.test(name) &&
        /\.[jt]sx?$/i.test(name) && name !== 'page.bundle.js') checkSourceReferences(decode(bytes), name, references)
    return bytes
  }
  const currentSource = await computeBuildSourceDigest(root, capture)
  const sourceHtml = files.get('index.html')
  const sourceCss = files.get('styles.css')
  const currentArtifacts = await computeBuildArtifactDigest(root, capture)
  if (!sourceHtml || !sourceCss || !assessBuildCurrentness({ report, currentSource, currentArtifacts }).fresh) {
    throw new Error('页面原型构建已过期，请重新构建并登记')
  }

  const assets = new Map()
  const inlineAsset = async (base, url) => {
    if (url.startsWith('#') || urlMime.test(url)) return url
    const name = assetPath(base, url)
    const mime = types[posix.extname(name).slice(1).toLowerCase()]
    if (!mime) throw new Error('不支持内嵌的原型资源：' + name.slice(0, 140))
    if (!assets.has(name)) assets.set(name, 'data:' + mime + ';base64,' + (await read(name)).toString('base64'))
    return assets.get(name)
  }

  const styles = new Map()
  for (const name of cssNames) {
    const css = decode(name === 'styles.css' ? sourceCss : files.get(name))
      .replace(/\/\*[#@]\s*sourceMappingURL=[\s\S]*?\*\//g, '')
    if (/@import\b/i.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))) throw new Error('评审样式含独立的 @import：' + name)
    const inlined = await replaceAsync(css, /\/\*[\s\S]*?\*\/|url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi, async match =>
      match[0].startsWith('/*') ? match[0] : 'url("' + await inlineAsset(name, match[1] ?? match[2] ?? match[3]) + '")')
    styles.set(name, '<style>' + inlined.replace(/<\/style/gi, '\\3C /style') + '</style>')
  }

  // The existing esbuild file loader emits relative string literals for copied assets.
  let script = decode(files.get('page.bundle.js')).replace(/^\s*\/\/[#@]\s*sourceMappingURL=.*$/gm, '')
  script = await replaceAsync(script, /(["'])(\.\/[^\s"'\\]+\.(?:png|jpe?g|gif|svg|webp|avif|ico|woff2?|otf|ttf))\1/gi,
    async match => {
      references.delete(match[2])
      return JSON.stringify(await inlineAsset('page.bundle.js', match[2]))
    })
  for (const value of references) {
    if (!script.includes(JSON.stringify(value))) continue
    script = script.replaceAll(JSON.stringify(value), JSON.stringify(await inlineAsset('page.bundle.js', value)))
  }
  let html = decode(sourceHtml)
  for (const name of cssNames) {
    const entry = new RegExp('<link\\s+rel=["\']stylesheet["\']\\s+href=["\']\\./' +
      name.replaceAll('.', '\\.') + '["\']\\s*/?>', 'gi')
    if ([...html.matchAll(entry)].length !== 1) throw new Error('页面原型入口样式无效：' + name)
    html = html.replace(entry, () => styles.get(name))
  }
  const scriptEntry = /<script\s+src=["']\.\/page\.bundle\.js["']\s*>\s*<\/script>/gi
  if ([...html.matchAll(scriptEntry)].length !== 1) throw new Error('页面原型缺少交互入口')
  html = html.replace(scriptEntry, () =>
    '<script src="data:text/javascript;base64,' + Buffer.from(script).toString('base64') + '"></script>')
  if (contentPolicy) {
    if (!/<head\s*>/i.test(html)) throw new Error('页面原型入口缺少文档头')
    html = html.replace(/<head\s*>/i, match =>
      match + '<meta http-equiv="Content-Security-Policy" content="' + contentPolicy + '">')
  }
  return html
}

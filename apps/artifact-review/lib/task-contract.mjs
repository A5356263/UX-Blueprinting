export const reviewLimits = Object.freeze({
  textBytes: 320_000,
  htmlBytes: 16 * 1024 * 1024,
  taskBytes: 32 * 1024 * 1024,
  requestBytes: 32 * 1024 * 1024 + 128 * 1024,
  itemCount: 32,
  titleLength: 160,
  taskTimeout: 45_000,
})

export const previewContentPolicy = [
  "default-src 'none'", "base-uri 'none'", "form-action 'none'",
  "script-src 'unsafe-inline' data:", "style-src 'unsafe-inline' data:",
  'img-src data:', 'font-src data:', 'media-src data:',
].join('; ')

export const validReviewTitle = title =>
  typeof title === 'string' && Boolean(title.trim()) && [...title].length <= reviewLimits.titleLength

export function assertReviewHtml(html) {
  if (!/^\s*<!doctype html>/i.test(html)) throw new Error('需要完整的 HTML 页面')
  const markup = html.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi, '$1</script>')
  if (/<(?:base|link|iframe|object|embed)\b|<meta\b[^>]*http-equiv\s*=\s*["']?refresh/i.test(markup)) {
    throw new Error('HTML 含外部文档、样式或自动跳转')
  }
  if (/<[a-z][^<>]*\s(?:srcset|imagesrcset|ping)\s*=/i.test(markup)) {
    throw new Error('评审 HTML 使用了暂未支持的资源列表')
  }
  for (const match of markup.matchAll(/\s(?:src|href|xlink:href|poster|action|formaction|background|data)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const value = (match[1] ?? match[2] ?? match[3]).trim()
    if (value && !/^(?:#|data:(?:image\/|font\/|text\/javascript;))/i.test(value)) {
      throw new Error('评审 HTML 含外部引用：' + value.slice(0, 140))
    }
  }
  const styles = [...markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>|\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
  for (const style of styles) {
    const css = (style[1] ?? style[2] ?? style[3]).replace(/\/\*[\s\S]*?\*\//g, '')
    if (/@import\b/i.test(css)) throw new Error('评审 HTML 含独立的样式导入')
    for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      if (!/^(?:#|data:(?:image\/|font\/))/i.test(match[1].trim())) throw new Error('评审 HTML 含外部样式资源')
    }
  }
}

import { notFound } from 'next/navigation'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { runtime as reviewRuntime } from '../../../lib/runtime.mjs'
import { isReviewError } from '../../../lib/publications.mjs'
import Comments from './comments.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const documentComponents = {
  a: ({ children }) => <span>{children}</span>,
  img: ({ alt }) => <span>{alt ?? ''}</span>,
  table: ({ children }) => <div className="table-scroll" tabIndex={0}><table>{children}</table></div>,
}

const formatDate = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Shanghai',
})

export default async function PublishedReview({ params }) {
  const { token } = await params
  let snapshot
  try {
    snapshot = reviewRuntime().service.read(token)
  } catch (error) {
    if (isReviewError(error) && error.status === 404) notFound()
    throw error
  }
  const markdown = snapshot.markdown.trimStart().replace(/^#[ \t]+[^\r\n]+(?:\r?\n|$)/, '')
  return (
    <main className="review-page">
      <header className="page-header">
        <span className="workbench-label">DSH 设计工作台</span>
        <span>设计规格评审</span>
      </header>
      <div className="review-layout">
        <article className="sheet" aria-labelledby="artifact-title">
          <header className="sheet-header">
            <h1 id="artifact-title">{snapshot.title}</h1>
            <p>发布于 <time dateTime={snapshot.publishedAt}>{formatDate.format(new Date(snapshot.publishedAt))}</time></p>
          </header>
          <div className="document">
            <Markdown skipHtml remarkPlugins={[remarkGfm]} components={documentComponents}>{markdown}</Markdown>
          </div>
        </article>
        <aside className="comments-panel" aria-labelledby="comments-heading">
          <h2 id="comments-heading">评论</h2>
          <Comments token={token} roomId={snapshot.roomId} />
        </aside>
      </div>
    </main>
  )
}

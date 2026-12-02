import { notFound } from 'next/navigation'
import { runtime as reviewRuntime } from '../../../lib/runtime.mjs'
import { isReviewError } from '../../../lib/publications.mjs'
import Comments from './comments.js'
import ReviewDocument from './review-document.js'
import TaskArtifacts from './task-artifacts.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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
  const taskReview = snapshot.kind === 'task'
  return (
    <main className="review-page">
      <header className="page-header">
        <span className="workbench-label">DSH 设计工作台</span>
        <span>{taskReview ? '任务评审' : '设计规格评审'}</span>
      </header>
      <div className="review-layout">
        <article className="sheet" aria-labelledby="artifact-title">
          <header className="sheet-header">
            <h1 id="artifact-title">{snapshot.title}</h1>
            <p>发布于 <time dateTime={snapshot.publishedAt}>{formatDate.format(new Date(snapshot.publishedAt))}</time></p>
          </header>
          {taskReview ? <TaskArtifacts token={token} items={snapshot.items} /> :
            <ReviewDocument content={snapshot.markdown} stripHeading />}
        </article>
        <aside className="comments-panel" aria-labelledby="comments-heading">
          <h2 id="comments-heading">评论</h2>
          <Comments token={token} roomId={snapshot.roomId} />
        </aside>
      </div>
    </main>
  )
}

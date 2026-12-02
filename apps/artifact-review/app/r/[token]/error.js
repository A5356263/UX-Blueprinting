'use client'

export default function ReviewError({ reset }) {
  return (
    <main className="message-panel">
      <h1>暂时无法打开规格</h1>
      <button type="button" onClick={reset}>重试</button>
    </main>
  )
}

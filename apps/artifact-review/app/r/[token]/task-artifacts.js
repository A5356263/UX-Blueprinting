'use client'

import { useEffect, useState } from 'react'
import ReviewDocument from './review-document.js'

export default function TaskArtifacts({ token, items }) {
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const url = selected ? '/api/reviews/' + token + '/content/' + selected.id : null
  const reload = () => {
    setResult(null)
    setAttempt(value => value + 1)
  }

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(url, {
          method: selected.format === 'html' ? 'HEAD' : 'GET',
          cache: 'no-store', signal: controller.signal,
        })
        if (!response.ok) throw new Error('ARTIFACT_UNAVAILABLE')
        const text = selected.format === 'markdown' ? await response.text() : null
        if (!controller.signal.aborted) setResult({ id: selected.id, text })
      } catch {
        if (!controller.signal.aborted) setResult({ id: selected.id, failed: true })
      }
    }
    void load()
    return () => controller.abort()
  }, [url, selected, attempt])

  return (
    <>
      <nav className="task-review-items" aria-label="评审产物">
        <ul>
          {items.map(item => <li key={item.id}>
            <button type="button" aria-pressed={selected?.id === item.id} onClick={() => {
              if (selected?.id === item.id) return
              setResult(null)
              setSelected(item)
            }}>{item.title}</button>
          </li>)}
        </ul>
      </nav>
      {selected && (
        <section className="task-review-content" aria-label={selected.title}>
          {result?.id !== selected.id ? <p role="status">正在打开产物…</p> :
            result.failed ? <p role="alert">暂时无法打开产物。<button type="button" onClick={reload}>重试</button></p> :
              selected.format === 'html' ?
                <>
                  <button className="review-frame-reload" type="button" onClick={reload}>重新加载</button>
                  <iframe className="review-frame" title={selected.title} src={url} sandbox="allow-scripts" referrerPolicy="no-referrer" />
                </> :
                <ReviewDocument content={result.text} />}
        </section>
      )}
    </>
  )
}

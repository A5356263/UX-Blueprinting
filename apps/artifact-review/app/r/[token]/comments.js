'use client'

import { useCallback, useState } from 'react'
import { LiveblocksProvider, RoomProvider, useErrorListener, useRoom, useStatus, useThreads } from '@liveblocks/react'
import { Composer, Thread } from '@liveblocks/react-ui'

const composerLabels = {
  COMPOSER_PLACEHOLDER: '写评论', COMPOSER_SEND: '发送',
  THREAD_COMPOSER_PLACEHOLDER: '写回复', THREAD_COMPOSER_SEND: '发送',
}

function CommentList({ access }) {
  const { threads, isLoading, error } = useThreads()
  const room = useRoom()
  const status = useStatus()
  const [providerError, setProviderError] = useState(false)
  useErrorListener(() => setProviderError(true))

  if (access === 'denied') {
    return <p className="comment-state" role="status">评论区已关闭。请向发布者确认链接。</p>
  }

  const unavailable = access === 'unavailable' || providerError || !!error || status === 'disconnected'
  return (
    <>
      {unavailable ? (
        <div className="comment-state" role="status">
          评论暂不可用。
          <button type="button" onClick={() => { setProviderError(false); room.reconnect() }}>重试</button>
        </div>
      ) : status !== 'connected' || isLoading ? (
        <p className="comment-state" role="status">正在连接评论区…</p>
      ) : null}
      <div className="threads">
        {threads?.map(thread => (
          <Thread key={thread.id} thread={thread} overrides={composerLabels}
            showComposer={!unavailable && status === 'connected'}
            showActions={false} showReactions={false} showAttachments={false}
            showResolveAction={false} showSubscription={false} showComposerFormattingControls={false} />
        ))}
      </div>
      {!unavailable && !isLoading && status === 'connected' && (
        <>
          {!threads?.length && <p className="comment-state">还没有评论。</p>}
          <Composer overrides={composerLabels} showAttachments={false} showFormattingControls={false} />
        </>
      )}
    </>
  )
}

export default function Comments({ token, roomId }) {
  const [access, setAccess] = useState('')
  const authEndpoint = useCallback(async room => {
    const response = await fetch('/api/reviews/' + token + '/liveblocks-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room }),
    }).catch(() => null)
    if (response?.status === 403 || response?.status === 404) {
      setAccess('denied')
      return { error: 'forbidden', reason: 'Review link unavailable' }
    }
    if (!response?.ok) {
      setAccess('unavailable')
      throw new Error('Comments temporarily unavailable')
    }
    setAccess('')
    return response.json()
  }, [token])

  return (
    <LiveblocksProvider authEndpoint={authEndpoint}
      resolveUsers={({ userIds }) => userIds.map(id => ({ name: '访客 ' + id.slice(-6) }))}>
      <RoomProvider id={roomId}>
        <CommentList access={access} />
      </RoomProvider>
    </LiveblocksProvider>
  )
}

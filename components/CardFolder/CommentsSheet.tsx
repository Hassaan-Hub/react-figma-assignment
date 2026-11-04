"use client";

import React, { useEffect, useState } from 'react'

/* Mobile-only bottom sheet for the full comment thread. It also exports the two
   comment primitives it has in common with the desktop section (CommentRow and
   AddComment) so both breakpoints render the same markup driven by the same
   state instead of maintaining parallel copies. */

export const CommentRow = ({ comment, liked, likeCount, onToggleLike }) => (
  <div className='flex gap-3'>
    <div
      className='w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-semibold'
      style={{ backgroundColor: comment.avatarColor || '#6b7280' }}
      aria-hidden='true'
    >
      {comment.name.charAt(0)}
    </div>

    <div className='flex-1 min-w-0'>
      <div className='flex items-center gap-2 mb-1'>
        <span className='text-white text-[13px] font-bold truncate'>{comment.name}</span>
        <span className='text-gray-400 text-xs shrink-0'>{comment.time}</span>
      </div>

      <p className='m-0 text-white text-sm leading-snug break-words'>{comment.text}</p>

      <div className='flex items-center gap-4 mt-1'>
        <button
          type='button'
          onClick={() => onToggleLike(comment.id)}
          aria-pressed={liked}
          aria-label={`Like comment by ${comment.name}`}
          className={`flex items-center gap-1.5 h-9 px-2 -ml-1.5 rounded-full cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            liked ? 'text-white' : 'text-gray-400 hover:bg-white/10 active:bg-white/20'
          }`}
        >
          <i
            className={liked ? 'ri-thumb-up-fill text-sm' : 'ri-thumb-up-line text-sm'}
            aria-hidden='true'
          />
          <span className='text-xs'>{likeCount}</span>
        </button>

        <button
          type='button'
          aria-label={`Reply to ${comment.name}`}
          className='flex items-center gap-1.5 h-9 px-2 rounded-full text-gray-400 cursor-pointer hover:bg-white/10 active:bg-white/20 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
        >
          <i className='ri-reply-line text-sm' aria-hidden='true' />
          <span className='text-xs'>Reply</span>
        </button>
      </div>
    </div>
  </div>
)

export const AddComment = ({
  avatar,
  onAdd,
  variant = 'desktop',
}: {
  avatar?: string
  onAdd: (text: string) => void
  variant?: 'desktop' | 'sheet'
}) => {
  const [draft, setDraft] = useState('')
  const trimmed = draft.trim()
  const canSubmit = trimmed.length > 0

  const submit = () => {
    if (!canSubmit) return

    onAdd(trimmed)
    setDraft('')
  }

  if (variant === 'sheet') {
    return (
      <div className='sticky bottom-0 shrink-0 flex items-center gap-2 p-3 bg-[#0f0f0f] border-t border-gray-800'>
        <div
          className='w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-semibold bg-[#AE7AFF]'
          aria-hidden='true'
        >
          Y
        </div>
        <div className='flex-1 min-w-0 flex items-center gap-1 h-10 px-4 rounded-full bg-white/10 focus-within:bg-white/15 transition-colors duration-150'>
          <input
            type='text'
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
            placeholder='Add a comment…'
            aria-label='Add a comment'
            className='flex-1 min-w-0 bg-transparent text-white text-sm outline-none placeholder:text-gray-400'
          />
          <button
            type='button'
            onClick={submit}
            disabled={!canSubmit}
            aria-label='Post comment'
            className={`w-9 h-9 shrink-0 flex items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              canSubmit
                ? 'text-white cursor-pointer hover:bg-white/15 active:bg-white/20'
                : 'text-gray-600 cursor-not-allowed'
            }`}
          >
            <i className='ri-send-plane-fill text-base' aria-hidden='true' />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className='flex items-start gap-3'>
      {avatar ? (
        <img src={avatar} alt='' className='w-10 h-10 rounded-full object-cover shrink-0' />
      ) : (
        <div
          className='w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-semibold bg-[#AE7AFF]'
          aria-hidden='true'
        >
          Y
        </div>
      )}

      <div className='flex-1 min-w-0'>
        <div className='flex items-center gap-3 border-b border-gray-600 focus-within:border-white transition-colors duration-150'>
          <input
            type='text'
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
            placeholder='Add a comment…'
            aria-label='Add a comment'
            className='flex-1 min-w-0 h-10 bg-transparent text-white text-sm outline-none placeholder:text-gray-400'
          />
        </div>

        {draft.length > 0 && (
          <div className='flex items-center justify-end gap-4 mt-3'>
            <button
              type='button'
              onClick={() => setDraft('')}
              className='h-9 px-3 rounded-full text-white text-sm font-medium cursor-pointer hover:bg-white/10 active:bg-white/20 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={submit}
              disabled={!canSubmit}
              className={`h-9 px-4 rounded-full text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                canSubmit
                  ? 'bg-[#AE7AFF] text-black cursor-pointer hover:bg-[#9c62f0] active:scale-95'
                  : 'bg-white/10 text-gray-500 cursor-not-allowed'
              }`}
            >
              Comment
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const CommentsSheet = ({ open, onClose, comments, count, onAdd, onToggleLike, likedIds }) => {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  /* mount off-screen, then flip a frame later so the sheet slides up */
  useEffect(() => {
    if (!open) {
      setEntered(false)
      return undefined
    }

    const frame = requestAnimationFrame(() => setEntered(true))

    return () => cancelAnimationFrame(frame)
  }, [open])

  if (!open) return null

  return (
    <div
      className='md:hidden fixed inset-0 z-[60] flex items-end'
      role='dialog'
      aria-modal='true'
      aria-label='Comments'
    >
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity duration-300 motion-reduce:transition-none ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden='true'
      />

      <div
        className={`relative w-full max-h-[85vh] bg-[#0f0f0f] rounded-t-2xl flex flex-col transition-transform duration-300 ease-out motion-reduce:transition-none ${
          entered ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className='shrink-0 pt-2.5 pb-1 flex justify-center'>
          <div className='w-10 h-1 rounded-full bg-white/25' aria-hidden='true' />
        </div>

        <div className='shrink-0 flex items-center justify-between gap-3 px-4 py-2 border-b border-gray-800'>
          <h2 className='m-0 text-white text-base font-semibold'>Comments {count}</h2>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close comments'
            className='w-9 h-9 -mr-1 flex items-center justify-center rounded-full text-gray-400 hover:bg-white/10 active:bg-white/20 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <i className='ri-close-line text-xl' aria-hidden='true' />
          </button>
        </div>

        <div className='flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          {comments.map((comment) => (
            <CommentRow
              key={comment.id}
              comment={comment}
              liked={Boolean(likedIds[comment.id])}
              likeCount={(comment.likes ?? 0) + (likedIds[comment.id] ? 1 : 0)}
              onToggleLike={onToggleLike}
            />
          ))}
        </div>

        <AddComment variant='sheet' onAdd={onAdd} />
      </div>
    </div>
  )
}

export default CommentsSheet

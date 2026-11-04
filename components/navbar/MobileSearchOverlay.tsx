"use client";

import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import SearchSuggestions from '@/components/navbar/SearchSuggestions'

/* Mobile-only (<768px) search panel. It reuses the navbar's single `text` state
   so the overlay input and the desktop input can never drift apart. */

const MobileSearchOverlay = ({ open, onClose, text, onChange, onSubmit, onClear, suggestions }) => {
  const inputRef = useRef(null)

  /* On open, prefill from the current ?q= (the shared state already holds it)
     and select the text so typing replaces the previous query. */
  useEffect(() => {
    if (!open) return undefined

    const frame = requestAnimationFrame(() => {
      const input = inputRef.current
      if (!input) return
      input.focus()
      input.select()
    })

    return () => cancelAnimationFrame(frame)
  }, [open])

  /* lock the page behind the panel, always restoring the previous value */
  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  /* Escape closes without searching */
  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)

    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  /* growing past the mobile breakpoint leaves the desktop field in charge */
  useEffect(() => {
    if (!open) return undefined

    const query = window.matchMedia('(min-width: 768px)')
    const onChange = (event) => {
      if (event.matches) onClose()
    }

    query.addEventListener('change', onChange)

    return () => query.removeEventListener('change', onChange)
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit(text)
  }

  const handleClear = () => {
    onClear()
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  /* the portal target: document.body, so the panel escapes the navbar's own
     `sticky z-50` stacking context and can cover the bottom tab bar */
  return createPortal(
    <div
      className='md:hidden fixed inset-0 z-[100]'
      role='dialog'
      aria-modal='true'
      aria-label='Search'
    >
      <div className='absolute inset-0 bg-black/60' onClick={onClose} aria-hidden='true' />

      <div className='relative w-full max-h-full bg-[#0f0f0f] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
        <form onSubmit={handleSubmit} className='flex items-center gap-2 h-14 px-3'>
          <button
            type='button'
            onClick={onClose}
            aria-label='Back'
            className='w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <i className='ri-arrow-left-line text-[24px]' aria-hidden='true' />
          </button>

          <div className='flex-1 min-w-0 flex items-center h-10 pl-4 pr-1 rounded-full bg-[#272727] focus-within:ring-1 focus-within:ring-white/40'>
            <input
              ref={inputRef}
              type='search'
              value={text}
              onChange={(event) => onChange(event.target.value)}
              placeholder='Search PLAY'
              enterKeyHint='search'
              autoComplete='off'
              aria-label='Search PLAY'
              className='flex-1 min-w-0 bg-transparent text-[16px] text-white outline-none placeholder:text-gray-400 appearance-none [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none'
            />

            {text && (
              <button
                type='button'
                onClick={handleClear}
                aria-label='Clear search'
                className='w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
              >
                <i className='ri-close-line text-[20px]' aria-hidden='true' />
              </button>
            )}

            <button
              type='submit'
              aria-label='Search'
              className='w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
            >
              <i className='ri-search-line text-[24px]' aria-hidden='true' />
            </button>
          </div>

          <button
            type='button'
            aria-label='Search with your voice'
            className='w-10 h-10 shrink-0 rounded-full bg-[#272727] flex items-center justify-center text-white hover:bg-white/20 active:bg-white/25 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <i className='ri-mic-fill text-[24px]' aria-hidden='true' />
          </button>
        </form>

        {suggestions.length > 0 && (
          <div className='pb-2'>
            <SearchSuggestions items={suggestions} onSelect={onSubmit} withIcons={false} />
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

export default MobileSearchOverlay

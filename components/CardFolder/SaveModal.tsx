"use client";

import React, { useEffect, useRef, useState } from 'react'

/* One dialog for both breakpoints: on mobile it is a bottom sheet, from md up it
   becomes a centred modal over the same backdrop. The panel markup is written
   once and only the positioning classes change. */

const PANEL =
  'relative w-full md:max-w-[420px] bg-[#0f0f0f] border border-gray-800 rounded-t-2xl md:rounded-2xl shadow-2xl max-h-[80vh] flex flex-col'

const SaveModal = ({ open, onClose, playlists, onToggle, onCreate, videoId }) => {
  const [name, setName] = useState('')
  const [entered, setEntered] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    /* the page scrolls inside its own container, but locking the body too keeps
       the rubber-band effect from firing behind the sheet on iOS */
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  /* the panel mounts in its off-screen position, then a frame later the
     transition is allowed to run so the sheet actually slides up */
  useEffect(() => {
    if (!open) {
      setEntered(false)
      return undefined
    }

    const frame = requestAnimationFrame(() => setEntered(true))

    return () => cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    if (open) setName('')
  }, [open])

  if (!open) return null

  const submit = () => {
    const created = onCreate(name, videoId)

    if (created) setName('')
  }

  return (
    <div
      className='fixed inset-0 z-[60] flex items-end md:items-center justify-center'
      role='dialog'
      aria-modal='true'
      aria-label='Save to Playlist'
    >
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity duration-300 motion-reduce:transition-none ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden='true'
      />

      <div
        className={`${PANEL} transition-all duration-300 ease-out motion-reduce:transition-none ${
          entered ? 'translate-y-0 opacity-100 md:scale-100' : 'translate-y-full opacity-0 md:translate-y-0 md:scale-95'
        }`}
      >
        <div className='flex items-center justify-between gap-3 p-4 pb-2 shrink-0'>
          <h2 className='m-0 text-white text-base font-semibold'>Save to Playlist</h2>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close'
            className='w-9 h-9 -mr-1 flex items-center justify-center rounded-full text-gray-400 hover:bg-white/10 active:bg-white/20 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <i className='ri-close-line text-xl' aria-hidden='true' />
          </button>
        </div>

        <div className='overflow-y-auto px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          <ul className='list-none m-0 p-0 flex flex-col'>
            {playlists.map((playlist) => {
              const checked = playlist.videoIds.includes(videoId)

              return (
                <li key={playlist.id}>
                  <label className='flex items-center gap-3 py-2.5 cursor-pointer select-none min-h-11'>
                    <input
                      type='checkbox'
                      checked={checked}
                      onChange={() => onToggle(playlist.id, videoId)}
                      className='w-5 h-5 shrink-0 accent-[#AE7AFF] cursor-pointer'
                    />
                    <span className='text-white text-sm truncate'>{playlist.name}</span>
                  </label>
                </li>
              )
            })}
          </ul>

          <div className='mt-3 pt-3 border-t border-gray-800'>
            <label
              htmlFor='new-playlist-name'
              className='block text-white text-sm font-medium mb-2'
            >
              Name
            </label>
            <input
              id='new-playlist-name'
              ref={inputRef}
              type='text'
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submit()
              }}
              placeholder='Enter playlist name'
              className='w-full h-10 px-3 rounded-lg bg-white/10 text-white text-sm outline-none placeholder:text-gray-400 focus:border-white focus:ring-1 focus:ring-white/60 transition-colors duration-150'
            />

            <button
              type='button'
              onClick={submit}
              className='mt-3 w-full h-10 rounded-lg bg-[#AE7AFF] text-black text-sm font-semibold cursor-pointer hover:bg-[#9c62f0] active:scale-[0.98] transition duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
            >
              Create new Playlist
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SaveModal

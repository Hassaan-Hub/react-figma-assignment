"use client";

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/* Three-dots menu. The same sheet is used by the desktop and the mobile
   three-dots button: full width on phones, a 600px centred panel from 640px up. */

const ITEMS = ['Sign In', 'Settings', 'Your data in PLAY', 'Open App', 'Feedback', 'Help']

const MoreMenuSheet = ({ open, onClose }) => {
  const [entered, setEntered] = useState(false)

  /* mount off-screen, then flip one frame later so the transition actually runs */
  useEffect(() => {
    if (!open) {
      setEntered(false)
      return undefined
    }

    const frame = requestAnimationFrame(() => setEntered(true))

    return () => cancelAnimationFrame(frame)
  }, [open])

  /* lock the page behind the sheet, always restoring the previous value */
  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  /* Escape closes */
  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)

    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  /* portalled to body so the sheet escapes the navbar's `sticky z-50`
     stacking context and can cover the mobile bottom tab bar */
  return createPortal(
    <>
      <div
        className={`fixed inset-0 z-[100] bg-black/60 transition-opacity duration-200 motion-reduce:transition-none ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden='true'
      />

      {/* the outer element only handles horizontal placement, the inner one owns
         the slide animation so the two transforms never compete */}
      <div
        role='dialog'
        aria-modal='true'
        aria-label='More options'
        className='fixed bottom-0 z-[101] w-full md:w-[600px] md:max-w-full md:left-1/2 md:-translate-x-1/2'
      >
        <div
          className={`w-full bg-[#212121] text-white rounded-t-2xl max-h-[70vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-transform duration-200 ease-out motion-reduce:transition-none ${
            entered ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div className='py-3 flex justify-center' aria-hidden='true'>
            <div className='w-10 h-1 rounded-full bg-white/30' />
          </div>

          <ul className='m-0 p-0 list-none pb-2'>
            {ITEMS.map((item) => (
              <li key={item}>
                <button
                  type='button'
                  onClick={onClose}
                  className='w-full min-h-[52px] px-5 flex items-center text-left text-[16px] text-white cursor-pointer transition-colors duration-100 hover:bg-white/10 active:bg-white/15 focus-visible:outline-none focus-visible:bg-white/10'
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>,
    document.body
  )
}

export default MoreMenuSheet

"use client";

import React, { useContext, useEffect, useRef, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import useQueryParam, { QUERY_EVENT } from '@/hooks/useQueryParam'
import { CardsDataContext } from '@/context/CardsDataContext'
import useRecentSearches from '@/hooks/useRecentSearches'
import SearchSuggestions from '@/components/navbar/SearchSuggestions'
import MobileSearchOverlay from '@/components/navbar/MobileSearchOverlay'
import MoreMenuSheet from '@/components/navbar/MoreMenuSheet'
import SignInSheet from '@/components/Auth/SignInSheet'
import { useAuth } from '@/context/AuthContext'

/* The search term lives in the URL (?q=) and only changes on submit - never on
   keystroke. `text` is the single piece of search state, shared by the desktop
   field and the mobile overlay so the two can never disagree. */

const MAX_SUGGESTIONS = 8

const Logo = '/logo.png'

const normalise = (value: unknown) => String(value ?? '').trim().replace(/\s+/g, ' ')

const ICON_BUTTON =
  'w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-white cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'

const Navbar = () => {
  const videos = useContext(CardsDataContext) || []
  const router = useRouter()
  const pathname = usePathname()
  const rawQuery = useQueryParam('q')
  const { recents, addRecent } = useRecentSearches()

  const [text, setText] = useState(() => normalise(rawQuery))
  const [fieldFocused, setFieldFocused] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [overlayOpen, setOverlayOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const { user } = useAuth()

  const searchRef = useRef<HTMLInputElement>(null)
  const dropRef = useRef<HTMLDivElement>(null)

  const query = normalise(rawQuery)

  /* reflect the URL back into the field: direct visit, reload, Back/Forward */
  useEffect(() => {
    setText(query)
  }, [query])

  /* any navigation dismisses both layers */
  useEffect(() => {
    setOverlayOpen(false)
    setMoreOpen(false)
  }, [pathname, query])

  /* only one of the overlay / sheet at a time */
  const openOverlay = () => {
    setMoreOpen(false)
    setOverlayOpen(true)
  }

  const openMore = () => {
    setOverlayOpen(false)
    setMoreOpen(true)
  }

  const submitSearch = (rawText: unknown) => {
    const term = normalise(rawText)

    /* an empty term never navigates and is never stored */
    if (!term) return

    addRecent(term)
    router.push(`/search?q=${encodeURIComponent(term)}`)
    /* same-route searches keep the pathname, so notify the query hook */
    requestAnimationFrame(() => window.dispatchEvent(new Event(QUERY_EVENT)))
    setOverlayOpen(false)
    setMoreOpen(false)
    setFieldFocused(false)
    setActiveIndex(-1)
    searchRef.current?.blur()
  }

  const clearText = () => {
    setText('')
    setActiveIndex(-1)
  }

  const clearAndFocus = () => {
    clearText()
    searchRef.current?.focus()
  }

  /* Recents stand in for suggestions while the field is empty. Once the user
     types, matching titles come first and authors only fill the gaps. The
     context hands out a fresh array on every render, so this stays a plain
     computation over a handful of videos rather than a memoised one. */
  const suggestions = (() => {
    const term = text.trim()

    if (!term) return recents.slice(0, MAX_SUGGESTIONS).map((item) => ({ text: item, type: 'recent' }))

    const needle = term.toLowerCase()
    const seen = new Set()
    const rows = []

    for (const video of videos) {
      if (rows.length >= MAX_SUGGESTIONS) break
      const title = video?.title
      if (title && title.toLowerCase().includes(needle) && !seen.has(title)) {
        seen.add(title)
        rows.push({ text: title, type: 'suggestion' })
      }
    }

    /* never the same string twice, even across titles and authors */
    for (const video of videos) {
      if (rows.length >= MAX_SUGGESTIONS) break
      const author = video?.author
      if (author && author.toLowerCase().includes(needle) && !seen.has(author)) {
        seen.add(author)
        rows.push({ text: author, type: 'suggestion' })
      }
    }

    return rows
  })()

  /* a click anywhere outside the field and its dropdown dismisses the list */
  useEffect(() => {
    if (!fieldFocused) return undefined

    const onPointerDown = (event) => {
      if (dropRef.current?.contains(event.target)) return
      if (searchRef.current?.contains(event.target)) return
      setFieldFocused(false)
    }

    document.addEventListener('pointerdown', onPointerDown)

    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [fieldFocused])

  const handleFieldKeyDown = (event) => {
    if (event.key === 'Escape') {
      setFieldFocused(false)
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!suggestions.length) return
      event.preventDefault()
      setActiveIndex((current) => {
        if (event.key === 'ArrowDown') return current + 1 >= suggestions.length ? 0 : current + 1
        return current - 1 < 0 ? suggestions.length - 1 : current - 1
      })
      return
    }

    /* Enter picks the highlighted row; with nothing highlighted the form
       submits the typed value instead */
    if (event.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      event.preventDefault()
      submitSearch(suggestions[activeIndex].text)
    }
  }

  return (
    <div className='sticky top-0 z-50 w-full h-[52px] md:h-[62px] bg-[#0f0f0f] text-white'>
      {/* ------------------------------- desktop ------------------------------ */}
      <div className='hidden md:grid h-full w-full grid-cols-[auto_1fr_auto] items-center px-4'>
        <div className='flex items-center gap-3'>
          <button type='button' aria-label='Menu' className={`${ICON_BUTTON} hover:bg-white/10 active:bg-white/20`}>
            <i className='ri-menu-line text-[24px]' aria-hidden='true' />
          </button>

          <button
            type='button'
            onClick={() => router.push('/')}
            aria-label='PLAY home'
            className='flex items-center cursor-pointer focus-visible:outline-none'
          >
            <img src={Logo} alt='PLAY' className='h-8 w-auto' />
          </button>
        </div>

        <div className='w-full max-w-[720px] mx-auto flex items-center'>
          <div className='relative flex-1 min-w-0' ref={dropRef}>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                submitSearch(text)
              }}
              className='flex items-center'
            >
              <div className='flex-1 min-w-0 h-10 flex items-center pl-4 pr-1 rounded-l-full border border-[#303030] bg-[#121212] focus-within:border-[#1c62b9]'>
                <input
                  ref={searchRef}
                  type='text'
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value)
                    setActiveIndex(-1)
                  }}
                  onFocus={() => setFieldFocused(true)}
                  onKeyDown={handleFieldKeyDown}
                  placeholder='Search'
                  enterKeyHint='search'
                  autoComplete='off'
                  aria-label='Search'
                  className='flex-1 min-w-0 bg-transparent text-[16px] text-white outline-none placeholder:text-gray-400'
                />

                {text && (
                  <button
                    type='button'
                    onClick={clearAndFocus}
                    aria-label='Clear search'
                    className='w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                  >
                    <i className='ri-close-line text-[20px]' aria-hidden='true' />
                  </button>
                )}
              </div>

              <button
                type='submit'
                aria-label='Search'
                className='w-16 h-10 shrink-0 rounded-r-full border border-l-0 border-[#303030] bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
              >
                <i className='ri-search-line text-[22px]' aria-hidden='true' />
              </button>
            </form>

            {fieldFocused && suggestions.length > 0 && (
              <div className='absolute top-full left-0 w-full mt-1 z-50 py-2 rounded-xl bg-[#212121] shadow-lg'>
                <SearchSuggestions
                  items={suggestions}
                  onSelect={submitSearch}
                  withIcons
                  activeIndex={activeIndex}
                />
              </div>
            )}
          </div>

          <button
            type='button'
            aria-label='Search with your voice'
            className={`${ICON_BUTTON} ml-3 bg-white/10 hover:bg-white/20 active:bg-white/25`}
          >
            <i className='ri-mic-fill text-[24px]' aria-hidden='true' />
          </button>
        </div>

        <div className='flex items-center justify-end gap-2'>
          <button
            type='button'
            onClick={openMore}
            aria-label='More options'
            aria-haspopup='dialog'
            className={`${ICON_BUTTON} hover:bg-white/10 active:bg-white/20`}
          >
            <i className='ri-more-2-fill text-[24px]' aria-hidden='true' />
          </button>

          <button
            type='button'
            aria-label='Sign in'
            onClick={() => setAuthOpen(true)}
            className='h-9 px-3 rounded-full border border-white/20 flex items-center gap-2 text-[14px] font-medium text-[#3ea6ff] cursor-pointer transition-colors duration-150 hover:bg-[#263850] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <i className='ri-account-circle-line text-[24px] text-[#3ea6ff]' aria-hidden='true' />
            <span>{user ? user.displayName : 'Sign in'}</span>
          </button>
        </div>
      </div>

      {/* ------------------------------- mobile ------------------------------- */}
      <div className='md:hidden h-full w-full flex items-center px-3 gap-1'>
        <button
          type='button'
          onClick={() => router.push('/')}
          aria-label='PLAY home'
          className='flex items-center shrink-0 cursor-pointer focus-visible:outline-none'
        >
          <img src={Logo} alt='PLAY' className='h-7 w-auto' />
        </button>

        <div className='ml-auto flex items-center gap-1'>
          <button
            type='button'
            onClick={openOverlay}
            aria-label='Search'
            aria-haspopup='dialog'
            className={`${ICON_BUTTON} hover:bg-white/10 active:bg-white/20`}
          >
            <i className='ri-search-line text-[24px]' aria-hidden='true' />
          </button>

          <button
            type='button'
            onClick={openMore}
            aria-label='More options'
            aria-haspopup='dialog'
            className={`${ICON_BUTTON} hover:bg-white/10 active:bg-white/20`}
          >
            <i className='ri-more-2-fill text-[24px]' aria-hidden='true' />
          </button>

          <button
            type='button'
            aria-label='Sign in'
            onClick={() => setAuthOpen(true)}
            className='h-9 px-3 rounded-full border border-white/20 flex items-center gap-2 text-[14px] font-medium text-white cursor-pointer transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <i className='ri-account-circle-line text-[24px]' aria-hidden='true' />
            {/* below 360px there is not enough room for the word, so the pill
                falls back to the icon alone */}
            <span className='hidden min-[360px]:inline'>{user ? user.displayName : 'Sign in'}</span>
          </button>
        </div>
      </div>

      <MobileSearchOverlay
        open={overlayOpen}
        onClose={() => setOverlayOpen(false)}
        text={text}
        onChange={setText}
        onSubmit={submitSearch}
        onClear={clearText}
        suggestions={suggestions}
      />

      <MoreMenuSheet open={moreOpen} onClose={() => setMoreOpen(false)} />

      <SignInSheet open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}

export default Navbar

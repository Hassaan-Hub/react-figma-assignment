"use client";

import React from 'react'

/* Shared row list for both suggestion surfaces (the desktop dropdown and the
   mobile search overlay). `withIcons` only adds the leading icon column that
   the desktop dropdown shows; the mobile overlay uses plain text rows. */

const SearchSuggestions = ({ items, onSelect, withIcons = false, activeIndex = -1 }) => {
  if (!items.length) return null

  return (
    <ul className='m-0 p-0 list-none'>
      {items.map((item, index) => {
        const isRecent = item.type === 'recent'

        return (
          <li key={`${item.type}-${item.text}`}>
            <button
              type='button'
              /* preventDefault on mousedown keeps the desktop input focused, so
                 clicking a row never loses the click to the blur handler first */
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onSelect(item.text)}
              className={`w-full flex items-center text-left text-[16px] cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:bg-white/10 ${
                withIcons ? 'h-9 gap-3 px-4' : 'py-3 px-4'
              } ${index === activeIndex ? 'bg-white/10' : 'hover:bg-white/10 active:bg-white/20'}`}
            >
              {withIcons && (
                <i
                  className={`shrink-0 text-[20px] text-gray-400 ${isRecent ? 'ri-history-line' : 'ri-search-line'}`}
                  aria-hidden='true'
                />
              )}

              <span className={`truncate ${isRecent ? 'text-[#3ea6ff]' : 'text-white'}`}>{item.text}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default SearchSuggestions

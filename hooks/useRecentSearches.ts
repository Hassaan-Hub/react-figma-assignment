import { useCallback, useState } from 'react'

/* Recent searches for the navbar. Persisted to localStorage and kept in React
   state so the suggestion lists re-render the moment a term is added/removed.
   Every storage touch is wrapped: a blocked or corrupted store must never
   break search. */

const KEY = 'play_recent_searches'
const MAX_ITEMS = 8

const normalise = (term) => String(term ?? '').trim().replace(/\s+/g, ' ')

const read = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(parsed) ? parsed.filter((t) => typeof t === 'string').slice(0, MAX_ITEMS) : []
  } catch {
    return []
  }
}

const write = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage unavailable (private mode / quota): the in-memory list still works */
  }
}

export default function useRecentSearches() {
  const [recents, setRecents] = useState(read)

  const addRecent = useCallback((term) => {
    const clean = normalise(term)
    if (!clean) return

    setRecents((current) => {
      /* re-searching an existing term moves it back to the top instead of
         creating a duplicate (case-insensitive) */
      const withoutDuplicate = current.filter((item) => item.toLowerCase() !== clean.toLowerCase())
      const next = [clean, ...withoutDuplicate].slice(0, MAX_ITEMS)
      write(next)
      return next
    })
  }, [])

  const removeRecent = useCallback((term) => {
    const target = normalise(term).toLowerCase()
    if (!target) return

    setRecents((current) => {
      const next = current.filter((item) => item.toLowerCase() !== target)
      write(next)
      return next
    })
  }, [])

  return { recents, addRecent, removeRecent }
}

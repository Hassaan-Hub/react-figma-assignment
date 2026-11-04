import { useCallback, useEffect, useRef, useState } from 'react'

/* Reads a JSON value out of localStorage. Private-mode Safari, disabled cookies
   and sandboxed iframes all throw here, so every failure falls back to the
   caller's initial value instead of taking the page down. */
const readStore = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key)

    if (raw === null) return fallback

    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

const writeStore = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* quota exceeded or storage blocked: keep the value in memory only */
  }
}

/**
 * useState that mirrors itself into localStorage.
 *
 * The value is keyed, so navigating to another video re-reads that video's
 * slice of storage instead of leaking the previous one. The reset happens
 * during render (React's documented "adjust state when a prop changes"
 * pattern) so the very first painted frame already shows the right data.
 */
const useLocalState = (key, initial) => {
  const [box, setBox] = useState(() => ({ key, value: readStore(key, initial) }))
  const initialRef = useRef(initial)

  initialRef.current = initial

  if (box.key !== key) {
    setBox({ key, value: readStore(key, initial) })
  }

  useEffect(() => {
    if (box.key === key) writeStore(key, box.value)
  }, [key, box])

  const setValue = useCallback(
    (next) => {
      setBox((current) => ({
        key,
        value: typeof next === 'function' ? next(current.value) : next,
      }))
    },
    [key],
  )

  const reset = useCallback(() => {
    setBox({ key, value: initialRef.current })
  }, [key])

  return [box.value, setValue, reset]
}

export default useLocalState

"use client";

import React, { useContext, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CardsDataContext, CardsLoadedContext } from '@/context/CardsDataContext'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'
import useLocalState from '@/hooks/useLocalState'
import SaveModal from '@/components/CardFolder/SaveModal'
import CommentsSheet, { AddComment, CommentRow } from '@/components/CardFolder/CommentsSheet'

const FALLBACK = {
  title: 'Video not found',
  views: '0 Views',
  time: 'Just now',
  author: 'Unknown',
  thumbnail: null,
  profile: null,
  likes: 0,
  dislikes: 0,
  followerCount: '0 Followers',
  followChannelName: 'Unknown',
  description: 'This video could not be found.',
  comments: [],
}

/* The dataset already carries its own unit words ("100K Views",
   "705K Subscribers"). These helpers strip the trailing unit so a template can
   put the word back in the right grammatical form without printing
   "100K Views views" or doubling "subscribers". */
const stripUnit = (value, unit) =>
  String(value ?? '')
    .replace(new RegExp(`\\s*${unit}\\.?\\s*$`, 'i'), '')
    .trim()

const SEED_PLAYLISTS = [
  { id: 'watch-later', name: 'Watch later', videoIds: [] },
  { id: 'favorites', name: 'Favorites', videoIds: [] },
  { id: 'coding', name: 'Coding', videoIds: [] },
  { id: 'music', name: 'Music', videoIds: [] },
]

const PILL_BODY =
  'shrink-0 items-center justify-center gap-2 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/25 text-white text-sm font-medium cursor-pointer transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'

/* icon-only square on mobile so the hit area stays 40px, labelled pill from md up */
const PILL = `inline-flex w-10 h-10 md:w-auto md:h-9 md:px-4 ${PILL_BODY}`

/* desktop-only labelled pill (display utilities are kept out of PILL_BODY so that
   `hidden` here is never overridden by a competing display class) */
const PILL_DESKTOP = `hidden md:inline-flex h-9 px-4 ${PILL_BODY}`

const ICON_BTN =
  'w-10 h-10 shrink-0 flex items-center justify-center rounded-full text-white cursor-pointer transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'

const CardDetail = ({ videoId }: { videoId: string }) => {
  const videos = useContext(CardsDataContext)
  const feedLoaded = useContext(CardsLoadedContext)
  const video = videos.find((v) => String(v.id) === String(videoId))

  /* derived before the hooks so a missing video still gets stable storage keys
     and hook order never changes between renders */
  const vid = video ? String(video.id) : 'none'
  const channelKey = video ? String(video.followChannelName || video.author || 'unknown') : 'unknown'
  const likeBase = Number(video?.likes) || 0

  const [vote, setVote] = useLocalState(`settub:vote:${vid}`, { like: false, dislike: false })
  const [subscribed, setSubscribed] = useLocalState(`settub:sub:${channelKey}`, false)
  const [addedComments, setAddedComments] = useLocalState(`settub:comments:${vid}`, [])
  const [commentLikes, setCommentLikes] = useLocalState(`settub:clikes:${vid}`, {})
  const [playlists, setPlaylists] = useLocalState('settub:playlists', SEED_PLAYLISTS)
  const { user } = useAuth()

  /* Signed-in users read their playlists from the API; the local copy above
     stays as the offline fallback so the UI behaves identically when the API
     is unreachable. */
  const [remotePlaylists, setRemotePlaylists] = useState(null)

  const [expanded, setExpanded] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [controlsOn, setControlsOn] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [autoplay, setAutoplay] = useState(true)
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
  )

  /* transient UI must not survive a jump to another video */
  useEffect(() => {
    setExpanded(false)
    setSaveOpen(false)
    setSheetOpen(false)
    setToast('')
    setControlsOn(false)
    setPlaying(false)
  }, [vid])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (event) => setIsMobile(event.matches)

    mq.addEventListener('change', onChange)

    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!toast) return undefined

    const timer = setTimeout(() => setToast(''), 2000)

    return () => clearTimeout(timer)
  }, [toast])

  const hideTimer = useRef(null)

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  /* Load the signed-in user's playlists once per session. */
  useEffect(() => {
    if (!user) {
      setRemotePlaylists(null)
      return undefined
    }

    let cancelled = false

    api
      .get('/playlists')
      .then((response) => {
        if (!cancelled) setRemotePlaylists(Array.isArray(response?.data) ? response.data : null)
      })
      .catch(() => {
        if (!cancelled) setRemotePlaylists(null)
      })

    return () => {
      cancelled = true
    }
  }, [user])

  const showControls = () => {
    setControlsOn(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setControlsOn(false), 3000)
  }

  if (!video) {
    /* The feed arrives from the API after mount, so hold a placeholder while it
       is in flight instead of claiming the video does not exist. */
    if (!feedLoaded) {
      return (
        <div className='flex-1 flex flex-col gap-4 p-4 animate-pulse motion-reduce:animate-none'>
          <div className='w-full aspect-video rounded-xl bg-white/10' />
          <div className='h-6 w-3/4 rounded bg-white/10' />
          <div className='h-4 w-1/2 rounded bg-white/10' />
        </div>
      )
    }

    return (
      <div className='flex-1 flex items-center justify-center text-gray-400 text-lg'>
        Video not found
      </div>
    )
  }

  const description = video.description || FALLBACK.description
  const baseComments = Array.isArray(video.comments) ? video.comments : []
  const comments = [...addedComments, ...baseComments]
  const commentCount = comments.length
  const likeCount = likeBase + (vote.like ? 1 : 0)
  const viewsNumber = stripUnit(video.views, 'views')
  const followerNumber = stripUnit(video.followerCount, 'subscribers')

  const activePlaylists = remotePlaylists ?? playlists
  const isSaved = activePlaylists.some((p) => p.videoIds.includes(vid))
  const savedCount = activePlaylists.filter((p) => p.videoIds.includes(vid)).length
  const latestComment = comments[0]

  const toggleExpanded = () => setExpanded((v) => !v)

  const toggleLike = () => {
    const next = vote.like ? 0 : 1

    setVote((v) => (v.like ? { like: false, dislike: false } : { like: true, dislike: false }))

    /* Fire-and-forget: the optimistic UI stays, and a failure simply leaves the
       local state in charge (offline / signed out). */
    if (user && video) {
      api.put(`/videos/${video.id}/vote`, { value: next }).catch(() => {})
    }
  }

  const toggleDislike = () => {
    const next = vote.dislike ? 0 : -1

    setVote((v) => (v.dislike ? { like: false, dislike: false } : { like: false, dislike: true }))

    if (user && video) {
      api.put(`/videos/${video.id}/vote`, { value: next }).catch(() => {})
    }
  }

  const toggleSubscribe = () => {
    setSubscribed((s) => !s)

    if (user && video?.channelId) {
      api.post(`/channels/${video.channelId}/subscribe`).catch(() => {})
    }
  }

  const addComment = (text) => {
    const tempId = `you-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

    setAddedComments((list) => [
      {
        id: tempId,
        name: user?.displayName || 'You',
        handle: user?.handle ? `@${user.handle}` : '@you',
        time: 'Just now',
        text,
        avatarColor: '#AE7AFF',
      },
      ...list,
    ])

    if (user && video) {
      api
        .post(`/videos/${video.id}/comments`, { body: text })
        .then((response) => {
          const saved = response?.data
          if (!saved) return
          /* Swap the optimistic row for the server row so likes/replies target a
             real id from now on. */
          setAddedComments((list) => list.map((c) => (c.id === tempId ? { ...saved, time: 'Just now' } : c)))
        })
        .catch(() => {})
    }
  }

  const toggleCommentLike = (commentId) => {
    const willLike = !commentLikes[commentId]

    setCommentLikes((map) => {
      const next = { ...map }

      if (next[commentId]) delete next[commentId]
      else next[commentId] = 1

      return next
    })

    if (user && typeof commentId === 'number') {
      api.put(`/comments/${commentId}/vote`, { value: willLike ? 1 : 0 }).catch(() => {})
    }
  }

  const togglePlaylist = (playlistId) => {
    const target = activePlaylists.find((p) => p.id === playlistId)
    const has = target ? target.videoIds.includes(vid) : false

    if (user && remotePlaylists) {
      api
        .put(`/playlists/${playlistId}/items`, {
          videoId: Number(vid),
          action: has ? 'remove' : 'add',
        })
        .then((response) => {
          const updated = response?.data
          if (!updated) return
          setRemotePlaylists((list) => list.map((p) => (p.id === updated.id ? updated : p)))
        })
        .catch(() => {})

      return
    }

    setPlaylists((list) =>
      list.map((p) => {
        if (p.id !== playlistId) return p

        const already = p.videoIds.includes(vid)

        return {
          ...p,
          videoIds: already ? p.videoIds.filter((v) => v !== vid) : [...p.videoIds, vid],
        }
      }),
    )
  }

  const createPlaylist = (name) => {
    const trimmed = name.trim()

    if (!trimmed) return false
    if (activePlaylists.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) return false

    if (user && remotePlaylists) {
      api
        .post('/playlists', { name: trimmed })
        .then((response) => {
          const created = response?.data
          if (!created) return

          api
            .put(`/playlists/${created.id}/items`, { videoId: Number(vid), action: 'add' })
            .then((result) => {
              const updated = result?.data || created
              setRemotePlaylists((list) => [...list, updated])
            })
            .catch(() => {
              setRemotePlaylists((list) => [...list, created])
            })
        })
        .catch(() => {})

      return true
    }

    setPlaylists((list) => [...list, { id: `pl-${Date.now()}`, name: trimmed, videoIds: [vid] }])

    return true
  }

  const onShare = async () => {
    const url = window.location.href

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: video.title, url })

        return
      } catch {
        /* dismissed by the user: fall back to copying the link */
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setToast('Link copied')
    } catch {
      setToast('Copy failed')
    }
  }

  /* static demo values: the player shows a sample seek position until real
     playback state is wired up */
  const elapsed = 35
  const total = 18 * 60 + 28
  const progress = `${((elapsed / total) * 100).toFixed(2)}%`

  return (
    <>
      <div className='contents md:block md:flex-1 md:overflow-y-auto md:p-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
        <div className='contents md:flex md:flex-col md:max-w-[900px] md:mx-auto md:gap-4'>

          {/* ---------------- Player ---------------- */}
          <div
            onClick={isMobile ? showControls : undefined}
            className='order-1 md:order-1 sticky top-0 z-20 w-full shrink-0 aspect-video rounded-none bg-black overflow-hidden flex items-center justify-center select-none md:relative md:z-auto md:shrink md:rounded-2xl md:bg-transparent'
          >
            <div className='absolute inset-0 bg-gradient-to-br from-teal-500/40 via-purple-500/40 to-pink-500/40' />
            {video.thumbnail && (
              <img src={video.thumbnail} alt='' className='absolute inset-0 w-full h-full object-cover' />
            )}

            <span
              className={`absolute top-2 left-2 z-10 bg-black/70 text-white text-xs font-medium px-2 py-0.5 rounded-full md:top-3 md:left-3 md:font-semibold md:px-3 md:py-1 transition-opacity duration-200 ${
                isMobile && controlsOn ? 'opacity-0' : 'opacity-100'
              }`}
            >
              Part 1
            </span>

            {/* poster play button: desktop always, mobile until the controls open */}
            {(!isMobile || !controlsOn) && (
              <button
                type='button'
                aria-label={playing ? 'Pause' : 'Play'}
                onClick={(event) => {
                  event.stopPropagation()
                  setPlaying((p) => !p)
                }}
                className={`w-14 h-14 md:w-[72px] md:h-[72px] rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center z-10 cursor-pointer active:scale-95 transition-transform duration-150 motion-reduce:transition-none md:active:scale-100 md:transition-none ${
                  isMobile ? '' : 'active:scale-95'
                }`}
              >
                <i
                  className={`text-white text-2xl md:text-3xl ${
                    playing ? 'ri-pause-fill' : 'ri-play-fill'
                  }`}
                  aria-hidden='true'
                />
              </button>
            )}

            {/* single progress bar: YouTube red on mobile, original bar on desktop */}
            <div className='absolute bottom-0 left-0 right-0 h-[3px] z-20 bg-white/25 md:h-[5px] md:bg-black/50'>
              <div
                className='h-full bg-[#ff0033] md:bg-gray-200'
                style={{ width: isMobile ? progress : '40%' }}
              />
              {isMobile && (
                <span
                  className='absolute -top-[4px] w-3 h-3 rounded-full bg-[#ff0033]'
                  style={{ left: `calc(${progress} - 6px)` }}
                />
              )}
            </div>

            {/* YouTube-style controls, mobile only, auto-hide after 3s */}
            <div
              className={`absolute inset-0 z-20 transition-opacity duration-200 motion-reduce:transition-none md:hidden ${
                controlsOn ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <div className='absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/50 to-transparent' />
              <div className='absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent' />

              <div className='absolute top-1.5 right-2 flex items-center gap-1'>
                <button
                  type='button'
                  onClick={() => setAutoplay((a) => !a)}
                  aria-pressed={autoplay}
                  aria-label='Autoplay'
                  className='w-12 h-9 p-1.5 flex items-center rounded-full bg-white/30 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                >
                  <span
                    className={`w-6 h-6 rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none ${
                      autoplay ? 'translate-x-3' : 'translate-x-0'
                    }`}
                  />
                </button>
                <button
                  type='button'
                  aria-label='Subtitles'
                  className={`${ICON_BTN} w-8 h-8 bg-black/40`}
                >
                  <i className='ri-closed-captioning-line text-lg' aria-hidden='true' />
                </button>
                <button
                  type='button'
                  aria-label='Settings'
                  className={`${ICON_BTN} w-8 h-8 bg-black/40`}
                >
                  <i className='ri-settings-3-line text-lg' aria-hidden='true' />
                </button>
              </div>

              <div className='absolute inset-0 flex items-center justify-center gap-3'>
                <button
                  type='button'
                  aria-label='Previous'
                  className='w-10 h-10 rounded-full bg-black/40 flex items-center justify-center text-white cursor-pointer active:scale-90 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                >
                  <i className='ri-skip-back-fill text-xl' aria-hidden='true' />
                </button>
                <button
                  type='button'
                  aria-label={playing ? 'Pause' : 'Play'}
                  onClick={() => setPlaying((p) => !p)}
                  className='w-14 h-14 rounded-full bg-black/40 flex items-center justify-center text-white cursor-pointer active:scale-90 transition-transform duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                >
                  <i
                    className={playing ? 'ri-pause-fill text-4xl' : 'ri-play-fill text-4xl'}
                    aria-hidden='true'
                  />
                </button>
                <button
                  type='button'
                  aria-label='Next'
                  className='w-10 h-10 rounded-full bg-black/40 flex items-center justify-center text-white cursor-pointer active:scale-90 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                >
                  <i className='ri-skip-forward-fill text-xl' aria-hidden='true' />
                </button>
              </div>

              <div className='absolute bottom-3 left-3 right-3 flex items-center justify-between'>
                <span className='text-white text-xs'>0:35 / 18:28</span>
                <button
                  type='button'
                  aria-label='Fullscreen'
                  className='w-10 h-10 flex items-center justify-center text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                >
                  <i className='ri-fullscreen-line text-lg' aria-hidden='true' />
                </button>
              </div>
            </div>
          </div>

          {/* ------------- Info panel: mobile card, dissolves on desktop ------------- */}
          <div
            onClick={isMobile ? toggleExpanded : undefined}
            className='order-2 mx-3 shrink-0 rounded-2xl bg-gradient-to-b from-[#1c1c1c] to-[#0f0f0f] p-3 cursor-pointer active:bg-white/5 md:contents md:cursor-default'
          >
            {/* title + meta */}
            <div className='md:order-1'>
              <h1
                className={`m-0 text-white text-[18px] font-bold leading-snug overflow-hidden transition-[max-height] duration-200 motion-reduce:transition-none ${
                  expanded ? 'max-h-[7rem] whitespace-normal' : 'max-h-[1.7rem] truncate'
                } md:max-h-none md:whitespace-normal md:text-xl md:leading-snug md:line-clamp-2`}
              >
                {video.title}
              </h1>

              <p className='md:hidden m-0 mt-1.5 text-gray-400 text-[13px] truncate'>
                {video.author} {likeCount} likes {viewsNumber} views {video.time}{' '}
                <span className='text-white font-medium'>...more</span>
              </p>
            </div>

            {/* description: inline part of the card on mobile, its own box on desktop.
                The whole card is the tap target on mobile, so this box only takes
                clicks from md up. */}
            <div
              onClick={isMobile ? undefined : toggleExpanded}
              className={`mt-1.5 cursor-pointer md:order-3 md:mt-0 md:hover:bg-white/15 rounded-xl transition-colors duration-150 ${
                expanded
                  ? 'max-h-[80rem] opacity-100'
                  : 'max-h-[2.7rem] opacity-95 md:max-h-none md:opacity-100'
              } md:bg-white/10 md:p-3 overflow-hidden`}
            >
              {/* the bold views line is the desktop signature; on mobile the same
                  data already sits in the meta line above */}
              <p className='hidden md:block m-0 text-white text-sm font-semibold'>
                {video.views} {video.time}
              </p>
              <p
                className={`m-0 text-white text-sm whitespace-pre-line ${
                  expanded ? '' : 'line-clamp-2'
                }`}
              >
                {description}
                {!expanded && <span className='font-semibold'> ...more</span>}
              </p>
              {expanded && (
                <button
                  type='button'
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleExpanded()
                  }}
                  className='mt-1 text-white text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded'
                >
                  Show less
                </button>
              )}
            </div>
          </div>

          {/* ------------- Channel + actions ------------- */}
          <div className='order-3 md:order-2 flex shrink-0 items-center gap-3 px-3 md:px-0 md:shrink'>
            <div className='flex items-center gap-3 min-w-0 shrink-0'>
              <Link
                href='/channel/yash-mittal'
                className='flex items-center gap-3 min-w-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
              >
                {video.profile && (
                  <img
                    src={video.profile}
                    alt=''
                    className='w-10 h-10 rounded-full object-cover shrink-0'
                  />
                )}
                <div className='hidden md:block min-w-0'>
                  <p className='m-0 text-white text-base font-medium leading-tight truncate'>
                    {video.followChannelName}
                  </p>
                  <p className='m-0 text-gray-400 text-xs'>{followerNumber} subscribers</p>
                </div>
              </Link>

              <button
                type='button'
                onClick={toggleSubscribe}
                aria-pressed={subscribed}
                className={`h-9 px-4 shrink-0 rounded-full text-sm font-medium cursor-pointer transition-colors duration-150 motion-reduce:transition-none active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  subscribed
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-white text-black hover:bg-white/90'
                }`}
              >
                <i
                  className={subscribed ? 'ri-notification-3-line' : 'ri-add-line'}
                  aria-hidden='true'
                />{' '}
                {subscribed ? 'Subscribed' : 'Subscribe'}
              </button>
            </div>

            {/* scrollable on narrow screens so the page never scrolls sideways */}
            <div className='flex-1 min-w-0 flex items-center justify-end gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
              <div className='flex items-center rounded-full bg-white/10 hover:bg-white/20 transition-colors duration-150 shrink-0'>
                <button
                  type='button'
                  onClick={toggleLike}
                  aria-pressed={vote.like}
                  aria-label='Like'
                  className={`h-9 px-3 md:px-4 flex items-center gap-1.5 rounded-l-full text-white text-sm font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    vote.like ? 'bg-white/20' : 'active:bg-white/25'
                  }`}
                >
                  <i
                    className={vote.like ? 'ri-thumb-up-fill' : 'ri-thumb-up-line'}
                    aria-hidden='true'
                  />
                  <span>{likeCount}</span>
                </button>
                <span className='w-px h-5 bg-white/20' aria-hidden='true' />
                <button
                  type='button'
                  onClick={toggleDislike}
                  aria-pressed={vote.dislike}
                  aria-label='Dislike'
                  className={`h-9 px-3 md:px-4 flex items-center rounded-r-full text-white cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    vote.dislike ? 'bg-white/20' : 'active:bg-white/25'
                  }`}
                >
                  <i
                    className={vote.dislike ? 'ri-thumb-down-fill' : 'ri-thumb-down-line'}
                    aria-hidden='true'
                  />
                </button>
              </div>

              <button type='button' onClick={onShare} aria-label='Share' className={PILL}>
                <i className='ri-share-forward-line text-lg' aria-hidden='true' />
                <span className='hidden md:inline'>Share</span>
              </button>

              <button
                type='button'
                onClick={() => setSaveOpen(true)}
                aria-label={isSaved ? 'Saved' : 'Save'}
                className={PILL}
              >
                <i
                  className={isSaved ? 'ri-bookmark-fill' : 'ri-bookmark-line'}
                  aria-hidden='true'
                />
                <span className='hidden md:inline'>{isSaved ? 'Saved' : 'Save'}</span>
                {savedCount > 1 && (
                  <span className='hidden md:inline text-gray-300'>({savedCount})</span>
                )}
              </button>

      <button type='button' aria-label='Ask' className={PILL_DESKTOP}>
        <i className='ri-question-line text-lg' aria-hidden='true' />
        <span>Ask</span>
      </button>

              <button
                type='button'
                aria-label='Download'
                className={PILL_DESKTOP}
              >
                <i className='ri-download-line text-lg' aria-hidden='true' />
                <span>Download</span>
              </button>

              <button type='button' aria-label='More actions' className={`${ICON_BTN} bg-white/10 hover:bg-white/20`}>
                <i className='ri-more-fill text-lg' aria-hidden='true' />
              </button>
            </div>
          </div>

          {/* ------------- Comments preview (mobile only) ------------- */}
          <button
            type='button'
            onClick={() => setSheetOpen(true)}
            aria-label={`Comments ${commentCount}. Open all comments`}
            className='order-4 md:hidden mx-3 shrink-0 text-left rounded-xl bg-white/10 p-3 cursor-pointer active:bg-white/20 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
          >
            <span className='flex items-center justify-between gap-2'>
              <span className='text-white text-[15px] font-medium'>
                Comments <span className='text-gray-400'>{commentCount}</span>
              </span>
              <span className='flex items-center gap-1.5' aria-hidden='true'>
                <span className='w-1.5 h-1.5 rounded-full bg-white' />
                <span className='w-1.5 h-1.5 rounded-full bg-white/30' />
              </span>
            </span>

            {latestComment && (
              <span className='flex items-center gap-2.5 mt-2.5'>
                <span
                  className='w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-semibold'
                  style={{ backgroundColor: latestComment.avatarColor || '#6b7280' }}
                  aria-hidden='true'
                >
                  {latestComment.name.charAt(0)}
                </span>
                <span className='min-w-0'>
                  <span className='block text-white text-[13px] font-bold'>
                    {latestComment.name}
                  </span>
                  <span className='block text-white text-sm truncate'>{latestComment.text}</span>
                </span>
              </span>
            )}
          </button>

          {/* ------------- Full comments (desktop only) ------------- */}
          <div className='hidden md:block md:order-4'>
            <div className='flex items-center justify-between gap-3 mb-5'>
              <h3 className='m-0 text-white text-xl font-bold'>{commentCount} Comments</h3>
              <button
                type='button'
                aria-label='Sort comments'
                className='flex items-center gap-2 h-9 px-4 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
              >
                <i className='ri-arrow-down-s-line text-lg' aria-hidden='true' />
                Sort by
              </button>
            </div>

            <AddComment variant='desktop' avatar={video.profile} onAdd={addComment} />

            <div className='flex flex-col gap-5 mt-6'>
              {comments.map((comment) => (
                <CommentRow
                  key={comment.id}
                  comment={comment}
                  liked={Boolean(commentLikes[comment.id])}
                  likeCount={
                    (comment.likes ?? 0) + (commentLikes[comment.id] ? 1 : 0)
                  }
                  onToggleLike={toggleCommentLike}
                />
              ))}
            </div>
          </div>

        </div>
      </div>

      <SaveModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        playlists={activePlaylists}
        onToggle={togglePlaylist}
        onCreate={createPlaylist}
        videoId={vid}
      />

      <CommentsSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        comments={comments}
        count={commentCount}
        onAdd={addComment}
        onToggleLike={toggleCommentLike}
        likedIds={commentLikes}
      />

      {toast && (
        <div
          role='status'
          className='fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-lg bg-white text-black text-sm font-medium shadow-lg'
        >
          {toast}
        </div>
      )}
    </>
  )
}

export default CardDetail

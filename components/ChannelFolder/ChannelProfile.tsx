"use client";

import React, { useContext, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CardsDataContext } from '@/context/CardsDataContext'
const profileImg = '/media/profile.png'

/* Channel profile page. Single responsive component: the mobile and desktop
   Figma frames are the same markup driven by `md:` / `lg:` breakpoints.
   :channelId is accepted by the route but ignored - only one channel exists. */

const CHANNEL = {
  name: 'Yash Mittal',
  handle: '@YashMittal',
  subscribers: '600k',
  subscribed: '220',
}

/* pure CSS mesh, no image asset */
const BANNER_BACKGROUND =
  'radial-gradient(at 15% 25%, #ff5fa2 0%, transparent 55%), radial-gradient(at 55% 15%, #ff9a5a 0%, transparent 50%), radial-gradient(at 90% 70%, #8a5cff 0%, transparent 55%), radial-gradient(at 10% 95%, #3d7bff 0%, transparent 55%), #5b3cff'

/* `empty` is the placeholder for the tabs that have no content yet */
const TABS = [
  { key: 'Videos', empty: null },
  { key: 'Playlist', empty: 'No playlists yet' },
  { key: 'Tweets', empty: 'No tweets yet' },
  { key: 'Following', empty: 'Not following anyone yet' },
]

/* edge to edge inside the content column - the shared layout adds no padding,
   so no negative margins are needed to reach the edges */
const ChannelBanner = () => (
  <div
    className='w-full h-[150px] md:h-[200px] lg:h-[240px] shrink-0'
    style={{ background: BANNER_BACKGROUND }}
    aria-hidden='true'
  />
)

const SubscribeButton = () => {
  const [subscribed, setSubscribed] = useState(false)

  return (
    <button
      type='button'
      onClick={() => setSubscribed((was) => !was)}
      aria-pressed={subscribed}
      className={`inline-flex items-center gap-2 h-10 px-4 text-[14px] font-medium cursor-pointer transition duration-150 motion-reduce:transition-none active:translate-y-px hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        subscribed
          ? 'bg-transparent text-[#ae7aff] border border-[#ae7aff]'
          : 'bg-[#ae7aff] text-black border border-transparent shadow-[2px_4px_0_0_#38333F]'
      }`}
    >
      <i
        className={`${subscribed ? 'ri-user-follow-line' : 'ri-user-add-line'} text-[18px] leading-none`}
        aria-hidden='true'
      />
      {subscribed ? 'Subscribed' : 'Subscribe'}
    </button>
  )
}

const BackButton = ({ className = '' }) => {
  const router = useRouter()

  const goBack = () => {
    if (window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <button
      type='button'
      onClick={goBack}
      className={`md:hidden inline-flex items-center gap-1.5 min-h-10 px-1 text-[14px] text-white cursor-pointer transition-opacity duration-150 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${className}`}
    >
      <i className='ri-arrow-left-line text-[18px] leading-none' aria-hidden='true' />
      Back
    </button>
  )
}

const ChannelHeader = () => (
  /* `relative` lifts the whole header above the banner and anchors Back */
  <div className='relative px-4 md:px-6 flex flex-col md:flex-row md:flex-wrap md:items-start md:gap-x-6'>
    <img
      src={profileImg}
      alt={`${CHANNEL.name} profile picture`}
      className='w-24 h-24 md:w-32 md:h-32 lg:w-[168px] lg:h-[168px] rounded-full object-cover ring-4 ring-black -mt-12 md:-mt-7 shrink-0'
    />

    <BackButton className='absolute right-4 md:right-6 top-3' />

    <div className='min-w-0 mt-3 md:mt-0 md:self-center'>
      <h1 className='m-0 text-[20px] md:text-[24px] font-bold text-white break-words'>{CHANNEL.name}</h1>
      <p className='m-0 mt-1 text-[14px] text-gray-400 break-words'>{CHANNEL.handle}</p>
      <p className='m-0 mt-1 text-[13px] md:text-[14px] text-gray-400'>
        {CHANNEL.subscribers} Subscribers &bull; {CHANNEL.subscribed} Subscribed
      </p>
    </div>

    <div className='mt-4 md:mt-0 md:ml-auto md:self-center'>
      <SubscribeButton />
    </div>
  </div>
)

const ChannelTabs = ({ activeTab, onChange }) => (
  <div className='px-4 md:px-6 mt-5 md:mt-6'>
    <div role='tablist' className='grid grid-cols-4 border-b border-gray-800'>
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab

        return (
          <button
            key={tab.key}
            type='button'
            role='tab'
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={`h-10 md:h-11 text-[12px] md:text-[14px] whitespace-nowrap text-center cursor-pointer transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
              isActive
                ? 'bg-white text-black font-medium border border-white'
                : 'bg-transparent text-gray-400 hover:text-white'
            }`}
          >
            {tab.key}
          </button>
        )
      })}
    </div>
  </div>
)

const VideoCard = ({ video }) => (
  <Link href={`/watch/${video.id}`} className='group block'>
    <img
      src={video.thumbnail}
      alt={video.title}
      loading='lazy'
      decoding='async'
      className='w-full aspect-video object-cover rounded-lg bg-[#111] group-hover:opacity-90 transition-opacity duration-150 motion-reduce:transition-none'
    />

    {/* the avatar and author are mobile-only, so desktop cards keep the
        thumbnail / title / meta rhythm of the Figma frame */}
    <div className='mt-2 flex gap-3'>
      <img
        src={video.profile}
        alt=''
        loading='lazy'
        decoding='async'
        className='md:hidden w-8 h-8 rounded-full object-cover shrink-0'
      />

      <div className='min-w-0'>
        <p className='m-0 text-[14px] font-medium text-white leading-snug line-clamp-2'>{video.title}</p>
        <p className='m-0 mt-1 text-[12px] text-gray-400'>
          {video.views} &bull; {video.time}
        </p>
        <p className='m-0 mt-1 text-[12px] text-gray-400 md:hidden'>{video.author}</p>
      </div>
    </div>
  </Link>
)

const ChannelProfile = () => {
  const videos = useContext(CardsDataContext)
  const [activeTab, setActiveTab] = useState('Videos')

  const activeEmpty = TABS.find((tab) => tab.key === activeTab)?.empty

  return (
    /* own scroll container: the shared layout clips its children with
       `overflow-hidden`, so the page has to scroll itself */
    <div className='flex-1 min-w-0 w-full overflow-y-auto bg-black [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
      <ChannelBanner />
      <ChannelHeader />
      <ChannelTabs activeTab={activeTab} onChange={setActiveTab} />

      <div
        role='tabpanel'
        className='px-4 md:px-6 mt-6 pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-8'
      >
        {activeEmpty ? (
          <div className='flex flex-col items-center justify-center py-16 text-[14px] text-gray-400'>
            {activeEmpty}
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-y-5 md:grid-cols-2 md:gap-x-4 md:gap-y-6 lg:grid-cols-3 xl:grid-cols-4'>
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default ChannelProfile

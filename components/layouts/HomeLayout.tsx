"use client";

import React, { useState } from 'react'
import Sidebar from '@/components/Sidebar/Sidebar'
import Navbar from '@/components/navbar/Navbar'

const MOBILE_TABS = [
  { key: 'home', label: 'Home', icon: 'ri-home-line' },
  { key: 'history', label: 'History', icon: 'ri-history-line' },
  { key: 'collection', label: 'Collection', icon: 'ri-folder-line' },
  { key: 'subscribers', label: 'Subscribers', icon: 'ri-user-line' },
]

/* Mirrors the original ChildAppMain: navbar, sidebar, routed content, and the
   mobile tab bar. Only the routing source changed (App Router children instead
   of react-router's <Routes>). */
const HomeLayout = ({ children }: { children: React.ReactNode }) => {
  const [activeKey, setActiveKey] = useState('home')

  return (
    <>
      <Navbar />
      <div className='h-[calc(100dvh-52px)] md:h-screen w-full flex flex-col'>
        <div className='flex flex-1 overflow-hidden'>
          <Sidebar activeKey={activeKey} onSelect={setActiveKey} />
          {children}
        </div>
        <nav
          className='md:hidden fixed inset-x-0 bottom-0 z-50 bg-[#0f0f0f] border-t border-white/12 pb-[env(safe-area-inset-bottom)]'
          aria-label='Primary'
        >
          <ul className='flex items-stretch m-0 p-0 list-none'>
            {MOBILE_TABS.map((tab) => {
              const isActive = tab.key === activeKey
              const tone = isActive ? 'text-[#ae7aff]' : 'text-white/60'

              return (
                <li key={tab.key} className='flex-1'>
                  <button
                    type='button'
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveKey(tab.key)}
                    className={`flex w-full flex-col items-center justify-center gap-1 py-2 px-1 cursor-pointer ${tone}`}
                  >
                    <i className={`${tab.icon} text-[20px] leading-none`} aria-hidden='true' />
                    <span className={`text-[10px] leading-none ${tone}`}>{tab.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </>
  )
}

export default HomeLayout

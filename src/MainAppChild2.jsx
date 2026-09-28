import React, { useState } from 'react'
import Sidebar from './component/Sidebar/Sidebar'
import CardDetail from './component/CardFolder/CardDetail'
import CardDetail2 from './component/CardFolder/CardDetail2'

/* mirrors the mobile tab bar inlined in ChildAppMain; /watch/:videoId is a
   separate route, so the bar has to be rendered here as well */
const MOBILE_TABS = [
  { key: 'home', label: 'Home', icon: 'ri-home-line' },
  { key: 'history', label: 'History', icon: 'ri-history-line' },
  { key: 'collection', label: 'Collection', icon: 'ri-folder-line' },
  { key: 'subscribers', label: 'Subscribers', icon: 'ri-user-line' },
]

const MainAppChild2 = () => {
  const [activeKey, setActiveKey] = useState('')

  return (
    <div className='h-[calc(100dvh-52px)] md:h-screen w-full flex flex-col'>
      <div className='flex flex-1 overflow-hidden'>
        {/* wrapper dissolves on desktop so the rail stays a direct flex child,
            and hides the compact icon rail on mobile */}
        <div className='hidden md:contents'>
          <Sidebar compact activeKey={activeKey} onSelect={setActiveKey} />
        </div>
        {/* one scrolling column on mobile (player, info panel, channel row,
            comments preview, then the recommended feed), side-by-side panels on
            desktop. No horizontal padding on mobile so the player can be truly
            edge-to-edge and every other block owns its own gutter. No top padding
            so the sticky player can sit flush under the navbar. */}
        <div className='flex flex-col flex-1 overflow-y-auto gap-3 pb-[calc(72px+env(safe-area-inset-bottom,0px))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-row md:gap-0 md:overflow-x-hidden md:overflow-y-hidden md:px-0 md:pt-0 md:pb-0'>
          <CardDetail />
          <CardDetail2 />
        </div>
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
  )
}

export default MainAppChild2

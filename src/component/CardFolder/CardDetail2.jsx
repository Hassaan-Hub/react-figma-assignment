import React, { useContext } from 'react'
import { CardsDataContext } from '../../Context/CardsDataContextProvider'
import { useNavigate } from 'react-router-dom'

const RecommendedRow = ({ video }) => {
  const navigate = useNavigate()

  return (
    <div
      className='flex flex-col md:flex-row gap-3 cursor-pointer active:opacity-80 md:active:opacity-100'
      onClick={() => navigate(`/watch/${video.id}`)}
    >
      <div className='w-full aspect-video rounded-xl md:w-[150px] md:aspect-auto md:h-[84px] md:rounded-[10px] overflow-hidden shrink-0 bg-gray-800'>
        {video.thumbnail && (
          <img src={video.thumbnail} alt="thumb" className='w-full h-full object-cover' />
        )}
      </div>
      {/* the wrapper dissolves on desktop so the text column keeps its place in
          the side-by-side row; on mobile it holds the avatar beside the text */}
      <div className='flex items-start gap-2.5 md:contents'>
        <img className='md:hidden w-9 h-9 rounded-full object-cover shrink-0' src={video.profile} alt="" />
        <div className='flex-1 flex flex-col gap-1 min-w-0'>
          <p className='text-white text-sm font-medium m-0 line-clamp-2 md:text-[13px] md:font-semibold md:leading-[1.5]'>{video.title}</p>
          {/* one combined meta line on mobile; desktop keeps its two stacked lines */}
          <p className='md:hidden text-gray-400 text-xs m-0 truncate'>{video.author} • {video.views} • {video.time}</p>
          <p className='hidden md:block text-gray-400 text-xs m-0'>{video.author}</p>
          <p className='hidden md:block text-gray-400 text-xs m-0'>{video.views} • {video.time}</p>
        </div>
      </div>
    </div>
  )
}

const CardDetail2 = () => {
  const videos = useContext(CardsDataContext)

  const recommended = videos.slice(0, 8)

  return (
    <div className='order-5 w-full shrink-0 px-3 md:order-none md:w-[320px] md:overflow-y-auto md:border-l md:border-gray-800 md:p-6 md:pl-2 md:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
      <h3 className='text-white text-[15px] font-semibold mb-4 m-0 md:text-lg md:font-bold'>
        <span className='md:hidden'>Up next</span>
        <span className='hidden md:inline'>Recommended</span>
      </h3>
      <div className='flex flex-col gap-5 md:gap-4'>
        {recommended.map((v) => (
          <RecommendedRow key={v.id} video={v} />
        ))}
      </div>
    </div>
  )
}

export default CardDetail2

"use client";

import { CardsDataContext } from '@/context/CardsDataContext';
import React, { useContext } from 'react'
import { useRouter } from 'next/navigation';
import useQueryParam from '@/hooks/useQueryParam';


const Search = ({ initialQuery = '' }: { initialQuery?: string }) => {

  const videos = useContext(CardsDataContext);
  const router = useRouter();

  /* the query lives in the URL, so a reload or a shared link keeps the results */
  const searchParams = useQueryParam('q', initialQuery);
  const searchText = (searchParams || '').trim();

  const needle = searchText.toLowerCase();

  /* no query at all (/search on its own) keeps showing the whole library */
  const filteredVideos = needle
    ? videos.filter((val) =>
        val.title.toLowerCase().includes(needle) || val.author.toLowerCase().includes(needle)
      )
    : videos;

  if (searchText && filteredVideos.length === 0) {
    return (
      <div className='w-full flex flex-col items-center justify-center gap-2 px-4 py-16 text-center'>
        <p className='m-0 text-[18px] font-medium text-white'>No results found for “{searchText}”</p>
        <p className='m-0 text-[14px] text-gray-400'>Try different keywords</p>
      </div>
    );
  }

  return (
    <div className='srchMain'>

      {filteredVideos.map((val, idx) => {
        return (
          <div className='flex flex-col md:flex-row cursor-pointer' key={idx} onClick={() => router.push(`/watch/${val.id}`)}>
            <img className='srchThumb' width={220} height={133.093017578125} src={val.thumbnail} alt="image" />
            <div className='srchTitDiv hidden md:block'>
              <p className='srchTitle'>{val.title}</p>
              <p className='srchPara'>{val.views} • {val.time}</p>
              <div className='flex items-center gap-2'>
                <img className='srchprofile' src={val.profile} alt="pr" />
                <p>{val.author}</p>
              </div>
              <p className='para hidden md:block'>Lorem ipsum dolor sit amet consectetur. Sagittis egestas justo adipiscing integer.</p>
            </div>
            <div className='flex items-start gap-2.5 md:hidden'>
              <img className='shrink-0 h-9 w-9 rounded-full object-cover' src={val.profile} alt="" />
              <div className='flex min-w-0 flex-1 flex-col'>
                <p className='line-clamp-2 text-[15px] leading-5 font-semibold text-white'>{val.title}</p>
                <p className='mt-1 truncate text-[12px] leading-[18px] text-gray-400'>{val.views} • {val.time}</p>
                <p className='truncate text-[12px] leading-[18px] text-gray-400'>{val.author}</p>
              </div>
            </div>
          </div>
        )
      })}

    </div>
  )
}

export default Search
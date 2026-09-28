import React from 'react'
import { Route, Routes } from 'react-router-dom'
import CardsMain from '../component/CardFolder/CardsMain'
import Search from '../component/searchFol/Search'
import ChannelProfile from '../component/ChannelFolder/ChannelProfile'

const RouteFolder = () => {
  return (
    <Routes>
      <Route path='/' element={<CardsMain />} />
      <Route path='/search' element={<Search />} />
      <Route path='/channel/:channelId' element={<ChannelProfile />} />
    </Routes>
  )
}

export default RouteFolder
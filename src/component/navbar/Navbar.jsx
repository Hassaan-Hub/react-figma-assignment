import React, { useEffect, useRef, useState } from 'react'
import Logo from '../../assets/logo.png'
import Dotdot from '../../assets/icon.png'
import searchIcon from '../../assets/search.png'
import './navbar.css'
import { useNavigate } from 'react-router-dom'

const Navbar = ({ children }) => {
  const navigate = useNavigate();
  const navRef = useRef(null);

  const [search, setSearch] = useState('')
  const [showMobileSearch, setShowMobileSearch] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)

  const handleSearch = (e) => {
    setSearch(e.target.value);
    navigate('/search', { state: { searchText: e.target.value } });
  }

  const toggleMobileSearch = () => {
    setShowMobileSearch((open) => !open)
    setShowMobileMenu(false)
  }

  const toggleMobileMenu = () => {
    setShowMobileMenu((open) => !open)
    setShowMobileSearch(false)
  }

  useEffect(() => {
    if (!showMobileSearch && !showMobileMenu) {
      return
    }

    function handleOutsidePointer(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setShowMobileSearch(false)
        setShowMobileMenu(false)
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointer)
    return () => document.removeEventListener('pointerdown', handleOutsidePointer)
  }, [showMobileSearch, showMobileMenu])


  return (
    <div
      ref={navRef}
      className='mainNav flex text-lg bg-black text-white font-semibold justify-between items-center px-10 py-1'
    >
      <div className='navBrand'>
        <img className='navLogo' src={Logo} alt="image" />
      </div>
      <img className='navLogoBadge' src={Logo} alt="SetTub" />
      <div className={showMobileSearch ? 'inputDiv navSearch navSearchOpen' : 'inputDiv navSearch'}>
        <img src={searchIcon} alt="Search" />
        <input
          className='border-none outline-none'
          type="text"
          placeholder='Search'
          value={search}
          onChange={handleSearch}
          aria-label='Search'
        />
      </div>
      <div className={showMobileMenu ? 'navAccount navAccountOpen flex gap-7 items-center' : 'navAccount flex gap-7 items-center'}>
        <img src={Dotdot} alt="" />
        <button>Login</button>
        <button className='signup px-3 text-black'>Sign up</button>
      </div>
      <div className='navMobileIcons'>
        <button
          type='button'
          className='navMobileIcon'
          aria-label={showMobileSearch ? 'Close search' : 'Search'}
          aria-expanded={showMobileSearch}
          onClick={toggleMobileSearch}
        >
          <i className={showMobileSearch ? 'ri-close-line' : 'ri-search-line'} aria-hidden='true' />
        </button>
        <button
          type='button'
          className='navMobileIcon'
          aria-label={showMobileMenu ? 'Close menu' : 'Menu'}
          aria-expanded={showMobileMenu}
          onClick={toggleMobileMenu}
        >
          <i className={showMobileMenu ? 'ri-close-line' : 'ri-menu-line'} aria-hidden='true' />
        </button>
      </div>
    </div>
  )
}

export default Navbar

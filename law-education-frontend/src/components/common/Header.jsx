import React, { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <header className="bg-primary-600 shadow sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3">
            <img src="/logo192.png" alt="Law Education" className="h-10 w-10" />
            <span className="text-white font-bold text-xl">Law Education</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex space-x-8">
            {[
              ['/', 'Home'],
              ['/courses', 'Courses'],
              ['/tutoring', 'Tutoring'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
            ].map(([path, label]) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-700 text-yellow-300'
                      : 'text-white hover:text-yellow-300'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Auth Links */}
          <div className="hidden md:flex items-center space-x-4">
            <Link
              to="/login"
              className="text-white border border-white px-4 py-2 rounded-lg font-medium hover:bg-white hover:text-primary-600 transition"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="bg-yellow-400 text-primary-900 px-4 py-2 rounded-lg font-semibold hover:bg-yellow-300 transition"
            >
              Register
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden text-white hover:text-yellow-300 focus:outline-none"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={
                  isMenuOpen
                    ? 'M6 18L18 6M6 6l12 12'
                    : 'M4 6h16M4 12h16M4 18h16'
                }
              />
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-primary-700 rounded-b-lg">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {[
                ['/', 'Home'],
                ['/courses', 'Courses'],
                ['/tutoring', 'Tutoring'],
                ['/about', 'About'],
                ['/contact', 'Contact'],
              ].map(([path, label]) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === '/'}
                  className="block px-3 py-2 rounded-md text-white hover:bg-primary-600 transition"
                >
                  {label}
                </NavLink>
              ))}
            </div>
            <div className="border-t border-primary-600 px-2 pb-3 pt-3 space-y-2">
              <Link to="/login" className="block text-white px-3 py-2 rounded-md hover:bg-primary-600 transition">
                Login
              </Link>
              <Link to="/register" className="block bg-yellow-400 text-primary-900 px-3 py-2 rounded-md font-semibold hover:bg-yellow-300 transition">
                Register
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
export default Header
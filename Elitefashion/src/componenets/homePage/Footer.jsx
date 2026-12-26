import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import { ThemData } from '../../contex/Theme'

const Footer = () => {
  const { adminToken } = useContext(ThemData)

  return (
    <footer className="w-full bg-zinc-950 text-zinc-300 border-t border-zinc-800 font-sans">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12 flex flex-col gap-10">
        {/* Top Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          {/* Brand / Tagline */}
          <div className="flex flex-col gap-2 max-w-sm">
            <Link
              to="/"
              className="text-2xl font-serif tracking-tight text-white hover:text-purple-300 transition-colors w-fit"
            >
              Where Fashion Meets Freedom
            </Link>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Curated essentials and statement pieces designed for everyday confidence.
            </p>
          </div>

          {/* Navigation Links */}
          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-medium"
          >
            <Link
              to="/about"
              className="text-zinc-300 hover:text-purple-300 transition-colors"
            >
              Our Story
            </Link>
            <Link
              to="/contact"
              className="text-zinc-300 hover:text-purple-300 transition-colors"
            >
              Contact
            </Link>
            <Link
              to={adminToken ? '/admin/dashboard' : '/admin_login'}
              className="inline-flex items-center px-4 py-2 rounded-full border border-zinc-700 text-zinc-200 hover:border-purple-500 hover:bg-purple-700/20 hover:text-white transition-all"
            >
              {adminToken ? 'Admin Dashboard' : 'Admin Login'}
            </Link>
          </nav>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© 2026 All rights reserved.</span>
          <span className="tracking-wide uppercase text-[11px] text-zinc-500">
            Crafted with care
          </span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
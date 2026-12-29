import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { ThemData } from '../../contex/Theme'

const Footer = () => {
  const { userDetail, authLoading } = useContext(ThemData)

  return (
    <footer className="w-full bg-zinc-950 text-zinc-300 border-t border-zinc-800 font-sans">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12 flex flex-col gap-10">
        {/* Top Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand / Tagline */}
          <div className="md:col-span-5 flex flex-col gap-2 max-w-sm">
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

          {/* Demo Contact Details */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              Contact Us
            </span>
            <ul className="flex flex-col gap-2.5 text-sm text-zinc-400">
              <li className="flex items-center gap-2.5">
                <Mail size={15} className="text-purple-400 shrink-0" />
                <a
                  href="mailto:support@example.com"
                  className="hover:text-purple-300 transition-colors"
                >
                  support@example.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={15} className="text-purple-400 shrink-0" />
                <a
                  href="tel:+919876543210"
                  className="hover:text-purple-300 transition-colors"
                >
                  +91 98765 43210
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={15} className="text-purple-400 shrink-0 mt-0.5" />
                <span>123 Fashion Street, Demo Nagar, Mumbai 400001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock size={15} className="text-purple-400 shrink-0" />
                <span>Mon – Sat: 10:00 AM – 7:00 PM</span>
              </li>
            </ul>
          </div>

          {/* Navigation Links */}
          <nav
            aria-label="Footer Navigation"
            className="md:col-span-3 flex flex-col md:items-end gap-4 text-sm font-medium"
          >
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              Quick Links
            </span>
            <Link
              to="/about"
              className="text-zinc-300 hover:text-purple-300 transition-colors"
            >
              Our Story
            </Link>

            {!authLoading && !userDetail && (
              <Link
                to="/admin_login"
                className="inline-flex items-center px-4 py-2 rounded-full border border-zinc-700 text-zinc-200 hover:border-purple-500 hover:bg-purple-700/20 hover:text-white transition-all w-fit"
              >
                Admin Login
              </Link>
            )}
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
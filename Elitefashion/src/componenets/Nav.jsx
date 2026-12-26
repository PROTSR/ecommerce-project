import React, { useContext, useState } from 'react'
import { Menu, ShoppingCart, UserRoundPen, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { ThemData } from '../contex/Theme'

const Nav = () => {
    const { userDetail, cartItems = [] } = useContext(ThemData)
    const [mobileOpen, setMobileOpen] = useState(false)

    const cartCount = cartItems.reduce(
        (sum, item) => sum + (item.quantity || 1),
        0
    )

    const linkClass = ({ isActive }) =>
        `text-sm font-medium transition-colors ${isActive ? 'text-purple-700 font-semibold' : 'text-zinc-600 hover:text-zinc-950'
        }`

    return (
        <header className="sticky top-0 z-50 w-full bg-white/85 backdrop-blur-md border-b border-zinc-200 font-sans text-zinc-950">
            <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                {/* Brand */}
                <NavLink
                    to="/"
                    className="text-xl sm:text-2xl font-serif font-medium tracking-tight text-zinc-950 whitespace-nowrap"
                >
                    Elite <span className="text-purple-700">Fashion</span>
                </NavLink>

                {/* Desktop Links */}
                <div className="hidden md:flex items-center gap-6">
                    <NavLink to="/" className={linkClass}>
                        Home
                    </NavLink>

                    <NavLink
                        to="/cart"
                        aria-label="Shopping Cart"
                        className={({ isActive }) =>
                            `relative p-2 rounded-full transition-colors ${isActive
                                ? 'bg-purple-50 text-purple-700'
                                : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                            }`
                        }
                    >
                        <ShoppingCart size={20} />
                        {cartCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-purple-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {cartCount}
                            </span>
                        )}
                    </NavLink>

                    {userDetail ? (
                        <NavLink
                            to="/profile"
                            aria-label="Profile"
                            className={({ isActive }) =>
                                `inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${isActive
                                    ? 'border-purple-700 bg-purple-50 text-purple-700'
                                    : 'border-zinc-200 text-zinc-800 hover:border-purple-700 hover:text-purple-700'
                                }`
                            }
                        >
                            <UserRoundPen size={16} />
                            <span>Profile</span>
                        </NavLink>
                    ) : (
                        <div className="flex items-center gap-3">
                            <NavLink to="/login" className={linkClass}>
                                Login
                            </NavLink>
                            <NavLink
                                to="/signup"
                                className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition-colors"
                            >
                                Sign up
                            </NavLink>
                        </div>
                    )}
                </div>

                {/* Mobile Actions */}
                <div className="flex md:hidden items-center gap-2">
                    <NavLink
                        to="/cart"
                        aria-label="Shopping Cart"
                        className="relative p-2 rounded-full text-zinc-800 hover:bg-zinc-100"
                    >
                        <ShoppingCart size={20} />
                        {cartCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-purple-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {cartCount}
                            </span>
                        )}
                    </NavLink>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-label="Toggle Menu"
                        className="p-2 rounded-lg border border-zinc-200 text-zinc-800 hover:bg-zinc-100 cursor-pointer"
                    >
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </nav>

            {/* Mobile Dropdown */}
            {mobileOpen && (
                <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-4 flex flex-col gap-3">
                    <NavLink
                        to="/"
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                            `px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-purple-50 text-purple-700 font-semibold' : 'text-zinc-700'
                            }`
                        }
                    >
                        Home
                    </NavLink>

                    {userDetail ? (
                        <NavLink
                            to="/profile"
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                        >
                            <UserRoundPen size={16} />
                            <span>Profile</span>
                        </NavLink>
                    ) : (
                        <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                            <NavLink
                                to="/login"
                                onClick={() => setMobileOpen(false)}
                                className="flex-1 text-center py-2.5 rounded-full border border-zinc-200 text-xs font-semibold text-zinc-800"
                            >
                                Login
                            </NavLink>
                            <NavLink
                                to="/signup"
                                onClick={() => setMobileOpen(false)}
                                className="flex-1 text-center py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
                            >
                                Sign up
                            </NavLink>
                        </div>
                    )}
                </div>
            )}
        </header>
    )
}

export default Nav
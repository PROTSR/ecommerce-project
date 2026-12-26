import React, { useEffect, useState } from 'react'
import {
    ChevronRight,
    LayoutDashboard,
    Menu,
    NotepadText,
    Package,
    TriangleAlert,
    UserPlus,
    Users,
    X,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Api } from '../../../contex/Api' // adjust path if Navigation.jsx is in a different folder

const PROFILE_ENDPOINT = '/api/admin_auth/admin-profile'

const NAV_ITEMS = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/productcrud', label: 'Products', icon: Package },
    { to: '/admin/stocks', label: 'Stock', icon: TriangleAlert },
    { to: '/admin/orders', label: 'Orders', icon: NotepadText },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/signup', label: 'Sign Up', icon: UserPlus },
]

const Navigation = ({ adminName: propAdminName }) => {
    const [isOpen, setIsOpen] = useState(false)
    const [fetchedName, setFetchedName] = useState('')

    useEffect(() => {
        // If parent explicitly passes adminName, skip fetching
        if (propAdminName) return

        let isMounted = true

        const loadAdminName = async () => {
            try {
                const response = await Api.get(PROFILE_ENDPOINT)
                const data = response.data?.data || response.data?.admin || response.data || {}
                if (isMounted && data?.name) {
                    setFetchedName(data.name)
                }
            } catch (err) {
                console.error('Failed to load admin name:', err)
            }
        }

        loadAdminName()

        // Update sidebar name immediately when AdminProfile saves changes
        const handleProfileUpdate = (e) => {
            if (e.detail?.name) {
                setFetchedName(e.detail.name)
            }
        }
        window.addEventListener('admin-profile-updated', handleProfileUpdate)

        return () => {
            isMounted = false
            window.removeEventListener('admin-profile-updated', handleProfileUpdate)
        }
    }, [propAdminName])

    const displayName = propAdminName || fetchedName || 'Admin'
    const initial = displayName.trim()?.[0]?.toUpperCase() || 'A'

    const renderLinks = (onNavigate) => (
        <div className="px-4 py-5 flex flex-col gap-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3">
                Main Navigation
            </span>
            <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            `flex items-center gap-3 h-10 px-3.5 text-sm font-semibold rounded-xl transition-colors ${isActive
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`
                        }
                    >
                        <Icon size={18} className="shrink-0" />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>
        </div>
    )

    return (
        <>
            {/* Mobile Top Bar */}
            <div className="lg:hidden col-span-full flex items-center justify-between px-4 h-16 bg-white border-b border-slate-200 sticky top-0 z-30">
                <Link
                    to="/admin/profile"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 min-w-0"
                >
                    <span className="bg-slate-900 text-white text-sm font-bold h-8 w-8 rounded-lg flex items-center justify-center shrink-0">
                        {initial}
                    </span>
                    <span className="text-sm font-bold text-slate-900 truncate">{displayName}</span>
                </Link>

                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    aria-label="Open navigation menu"
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                    <Menu size={20} />
                </button>
            </div>

            {/* Mobile Drawer Overlay */}
            {isOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex">
                    <div
                        onClick={() => setIsOpen(false)}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
                    />
                    <aside className="relative w-64 max-w-[80vw] h-full bg-white border-r border-slate-200 flex flex-col shadow-2xl">
                        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
                            <Link
                                to="/admin/profile"
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-2.5 min-w-0"
                            >
                                <span className="bg-slate-900 text-white text-sm font-bold h-8 w-8 rounded-lg flex items-center justify-center shrink-0">
                                    {initial}
                                </span>
                                <span className="text-sm font-bold text-slate-900 truncate">{displayName}</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                aria-label="Close navigation menu"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        {renderLinks(() => setIsOpen(false))}
                    </aside>
                </div>
            )}

            {/* Desktop Sticky Sidebar */}
            <aside className="hidden lg:flex lg:col-span-2 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-white border-r border-slate-200">
                <Link
                    to="/admin/profile"
                    className="h-20 flex items-center justify-between gap-2 px-5 border-b border-slate-200 hover:bg-slate-50 transition-colors shrink-0 group"
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="bg-slate-900 text-white text-base font-bold h-9 w-9 rounded-lg flex items-center justify-center shrink-0">
                            {initial}
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate group-hover:underline">
                                {displayName}
                            </p>
                            <p className="text-[11px] text-slate-400 font-medium">View Profile</p>
                        </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-400 group-hover:text-slate-700 shrink-0" />
                </Link>

                <div className="flex-1 overflow-y-auto">{renderLinks()}</div>
            </aside>
        </>
    )
}

export default Navigation
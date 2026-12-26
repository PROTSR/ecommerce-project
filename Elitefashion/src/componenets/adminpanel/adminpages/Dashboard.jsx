import React, { useCallback, useEffect, useState } from 'react'
import {
    AlertTriangle,
    ArrowRight,
    IndianRupee,
    Loader2,
    Package,
    Plus,
    RefreshCw,
    ShoppingBag,
    Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Api, stockAnalytics } from '../../../contex/Api'

const CURRENCY = '₹'

// Update these paths to match your App.jsx routes
const ROUTES = {
    addProduct: '/admin/productcrud/addproduct',
    products: '/admin/productcrud',
    orders: '/admin/orders',
    customers: '/admin/customers',
    stocks: '/admin/stocks',
}

const formatCurrency = (amount) =>
    `${CURRENCY}${Number(amount || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`

const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
    })
}

const Dashboard = () => {
    const navigate = useNavigate()

    const [isLoading, setIsLoading] = useState(true)
    const [recentOrders, setRecentOrders] = useState([])
    const [lowStockItems, setLowStockItems] = useState([])
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalOrders: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
        totalCustomers: 0,
        newThisMonth: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
    })

    const loadDashboard = useCallback(async () => {
        setIsLoading(true)

        const [ordersRes, customersRes, stockRes] = await Promise.allSettled([
            Api.query('/api/orders/admin', { page: 1, limit: 5 }),
            Api.query('/api/customers/admin', { page: 1, limit: 1 }),
            stockAnalytics('', 'LOWEST_STOCK', 1),
        ])

        const nextStats = {
            totalRevenue: 0,
            totalOrders: 0,
            pendingOrders: 0,
            deliveredOrders: 0,
            totalCustomers: 0,
            newThisMonth: 0,
            lowStockCount: 0,
            outOfStockCount: 0,
        }

        if (ordersRes.status === 'fulfilled' && ordersRes.value?.status === 200) {
            const payload = ordersRes.value.data || {}
            setRecentOrders(Array.isArray(payload.data) ? payload.data : [])
            nextStats.totalRevenue = Number(payload.stats?.totalRevenue) || 0
            nextStats.totalOrders = Number(payload.stats?.totalOrders) || 0
            nextStats.pendingOrders = Number(payload.stats?.pendingOrders) || 0
            nextStats.deliveredOrders = Number(payload.stats?.deliveredOrders) || 0
        } else if (ordersRes.status === 'rejected') {
            console.error('Orders dashboard fetch failed:', ordersRes.reason)
        }

        if (customersRes.status === 'fulfilled' && customersRes.value?.status === 200) {
            const payload = customersRes.value.data || {}
            nextStats.totalCustomers = Number(payload.stats?.totalCustomers) || 0
            nextStats.newThisMonth = Number(payload.stats?.newThisMonth) || 0
        } else if (customersRes.status === 'rejected') {
            console.error('Customers dashboard fetch failed:', customersRes.reason)
        }

        if (stockRes.status === 'fulfilled' && stockRes.value?.status === 200) {
            const payload = stockRes.value.data || {}
            const items = Array.isArray(payload.data) ? payload.data : []
            setLowStockItems(items.slice(0, 5))
            nextStats.lowStockCount = Number(payload.lowStockCount) || 0
            nextStats.outOfStockCount = Number(payload.outOfStockCount) || 0
        } else if (stockRes.status === 'rejected') {
            console.error('Stock dashboard fetch failed:', stockRes.reason)
        }

        setStats(nextStats)
        setIsLoading(false)
    }, [])

    useEffect(() => {
        loadDashboard()
    }, [loadDashboard])

    const stockAlerts = stats.lowStockCount + stats.outOfStockCount

    return (
        <section className="h-full col-span-10 min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 md:p-8 font-sans">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                            Dashboard
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Quick overview of your store performance.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={loadDashboard}
                            disabled={isLoading}
                            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.addProduct)}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            <Plus className="w-4 h-4" strokeWidth={2.5} />
                            Add Product
                        </button>
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div
                        onClick={() => navigate(ROUTES.orders)}
                        className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Revenue
                            </span>
                            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                                <IndianRupee className="w-4 h-4" />
                            </div>
                        </div>
                        <p className="text-2xl font-extrabold text-slate-900 truncate">
                            {formatCurrency(stats.totalRevenue)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">From paid orders</p>
                    </div>

                    <div
                        onClick={() => navigate(ROUTES.orders)}
                        className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Orders
                            </span>
                            <div className="p-2 bg-slate-50 rounded-xl text-slate-600">
                                <ShoppingBag className="w-4 h-4" />
                            </div>
                        </div>
                        <p className="text-3xl font-extrabold text-slate-900">{stats.totalOrders}</p>
                        <p className="text-xs text-amber-600 font-medium mt-1">
                            {stats.pendingOrders} pending delivery
                        </p>
                    </div>

                    <div
                        onClick={() => navigate(ROUTES.customers)}
                        className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Customers
                            </span>
                            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                                <Users className="w-4 h-4" />
                            </div>
                        </div>
                        <p className="text-3xl font-extrabold text-slate-900">{stats.totalCustomers}</p>
                        <p className="text-xs text-emerald-600 font-medium mt-1">
                            +{stats.newThisMonth} this month
                        </p>
                    </div>

                    <div
                        onClick={() => navigate(ROUTES.stocks)}
                        className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Stock Alerts
                            </span>
                            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
                                <AlertTriangle className="w-4 h-4" />
                            </div>
                        </div>
                        <p className="text-3xl font-extrabold text-amber-600">{stockAlerts}</p>
                        <p className="text-xs text-slate-500 mt-1">
                            {stats.outOfStockCount} out · {stats.lowStockCount} low
                        </p>
                    </div>
                </div>

                {/* Main 2-Column Section */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Recent Orders */}
                    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
                            <button
                                type="button"
                                onClick={() => navigate(ROUTES.orders)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                                View all
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {isLoading ? (
                            <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Loading orders...
                            </div>
                        ) : recentOrders.length === 0 ? (
                            <div className="py-12 text-center text-sm text-slate-400">
                                No recent orders yet.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {recentOrders.map((order) => (
                                    <div
                                        key={order._id}
                                        className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-900 truncate">
                                                {order.customer?.name || 'Customer'}
                                            </p>
                                            <p className="text-xs text-slate-400 font-mono">
                                                #{order._id?.slice(-8).toUpperCase()} · {formatDate(order.createdAt)}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${order.isDelevered
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                                    }`}
                                            >
                                                {order.isDelevered ? 'Delivered' : 'Pending'}
                                            </span>
                                            <span className="text-sm font-bold text-slate-900 min-w-[80px] text-right">
                                                {formatCurrency(order.totalPrice)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Inventory Alerts */}
                    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-slate-900">Lowest Stock SKUs</h2>
                            <button
                                type="button"
                                onClick={() => navigate(ROUTES.stocks)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                                Manage
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {isLoading ? (
                            <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Loading inventory...
                            </div>
                        ) : lowStockItems.length === 0 ? (
                            <div className="py-12 text-center text-sm text-slate-400">
                                No stock data available.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {lowStockItems.map((item, idx) => (
                                    <div
                                        key={item.sku || idx}
                                        className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                                                {item.image ? (
                                                    <img
                                                        src={item.image}
                                                        alt={item.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <Package className="w-4 h-4 text-slate-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-slate-900 truncate">
                                                    {item.name}
                                                </p>
                                                <p className="text-[11px] font-mono text-slate-400 truncate">
                                                    {item.sku}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 ${item.stock <= 0
                                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                : item.stock <= 5
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                }`}
                                        >
                                            {item.stock} left
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Dashboard
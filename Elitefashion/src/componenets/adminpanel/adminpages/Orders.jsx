import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  IndianRupee,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react'
import { useInView } from 'react-intersection-observer'
import { Api } from '../../../contex/Api'

const PAGE_LIMIT = 10
const DEBOUNCE_MS = 350
const CURRENCY = '₹' // change to '$' if needed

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
    year: 'numeric',
  })
}

const Orders = () => {
  // Refs for race-free infinite scroll
  const pageRef = useRef(1)
  const isFetchingRef = useRef(false)
  const hasMoreRef = useRef(true)
  const requestIdRef = useRef(0)
  const orderIdsRef = useRef(new Set())

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [paymentFilter, setPaymentFilter] = useState('ALL')

  // Data & Stats
  const [orders, setOrders] = useState([])
  const [filteredTotal, setFilteredTotal] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    unpaidOrders: 0,
    totalRevenue: 0,
  })

  // UI states
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [error, setError] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)

  // Debounce search input
  useEffect(() => {
    if (searchQuery === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  const fetchOrders = useCallback(
    async (pageToFetch, isReset = false) => {
      if (!isReset && (isFetchingRef.current || !hasMoreRef.current)) return

      const requestId = ++requestIdRef.current
      isFetchingRef.current = true
      setError(null)

      if (isReset) {
        setIsLoading(true)
        setOrders([])
        setFilteredTotal(0)
        orderIdsRef.current = new Set()
        pageRef.current = 1
        hasMoreRef.current = true
        setHasMore(true)
      } else {
        setIsFetchingMore(true)
      }

      try {
        const params = {
          page: pageToFetch,
          limit: PAGE_LIMIT,
        }

        if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
        if (statusFilter !== 'ALL') params.status = statusFilter
        if (paymentFilter !== 'ALL') params.payment = paymentFilter

        const response = await Api.query('/api/products/orders', params)
        if (requestId !== requestIdRef.current) return

        const payload = response.data || {}
        const items = Array.isArray(payload.data) ? payload.data : []

        if (payload.stats) {
          setStats({
            totalOrders: Number(payload.stats.totalOrders) || 0,
            pendingOrders: Number(payload.stats.pendingOrders) || 0,
            deliveredOrders: Number(payload.stats.deliveredOrders) || 0,
            unpaidOrders: Number(payload.stats.unpaidOrders) || 0,
            totalRevenue: Number(payload.stats.totalRevenue) || 0,
          })
        }

        if (typeof payload.total === 'number') {
          setFilteredTotal(payload.total)
        }

        const nextHasMore =
          typeof payload.hasMore === 'boolean'
            ? payload.hasMore
            : typeof payload.totalPages === 'number'
              ? pageToFetch < payload.totalPages
              : items.length === PAGE_LIMIT

        if (isReset) {
          orderIdsRef.current = new Set(items.map((o) => o._id).filter(Boolean))
          setOrders(items)
          pageRef.current = pageToFetch
          hasMoreRef.current = nextHasMore
          setHasMore(nextHasMore)
        } else {
          const uniqueNew = items.filter((o) => !o._id || !orderIdsRef.current.has(o._id))
          uniqueNew.forEach((o) => o._id && orderIdsRef.current.add(o._id))

          if (uniqueNew.length > 0) {
            setOrders((prev) => [...prev, ...uniqueNew])
          }

          // Stop immediately if backend returns 0 new unique orders (prevents loops)
          const shouldContinue = uniqueNew.length > 0 && nextHasMore
          pageRef.current = pageToFetch
          hasMoreRef.current = shouldContinue
          setHasMore(shouldContinue)
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return
        console.error(err)
        setError('Failed to load orders. Please try again.')
        hasMoreRef.current = false
        setHasMore(false)
      } finally {
        if (requestId === requestIdRef.current) {
          isFetchingRef.current = false
          setIsLoading(false)
          setIsFetchingMore(false)
        }
      }
    },
    [debouncedSearch, statusFilter, paymentFilter]
  )

  // Initial load & reset on filter changes
  useEffect(() => {
    fetchOrders(1, true)
  }, [fetchOrders])

  // Infinite scroll sentinel observer
  const { ref: loadMoreRef } = useInView({
    rootMargin: '80px',
    threshold: 0,
    skip: !hasMore || isLoading || Boolean(error),
    onChange: (inView) => {
      if (inView && !isFetchingRef.current && hasMoreRef.current) {
        fetchOrders(pageRef.current + 1, false)
      }
    },
  })

  const handleStatusCardClick = (targetStatus) => {
    setStatusFilter((prev) => (prev === targetStatus ? 'ALL' : targetStatus))
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setDebouncedSearch('')
    setStatusFilter('ALL')
    setPaymentFilter('ALL')
  }

  const handleRetry = () => {
    const shouldReset = orders.length === 0
    hasMoreRef.current = true
    setHasMore(true)
    fetchOrders(shouldReset ? 1 : pageRef.current + 1, shouldReset)
  }

  // Update payment or delivery status from the details modal
  const handleStatusUpdate = async (order, changes) => {
    setUpdatingOrderId(order._id)
    try {
      // Uses your `PATCH /api/orders/:id/status` endpoint
      const response = await Api.patch(`/api/products/update/${order._id}`, changes)
      if (response.status === 200) {
        const updated = response.data?.data || { ...order, ...changes }

        // Keep scroll position by updating the row in place
        setOrders((prev) =>
          prev.map((item) =>
            item._id === order._id ? { ...item, ...updated, customer: item.customer } : item
          )
        )
        setSelectedOrder((prev) =>
          prev?._id === order._id ? { ...prev, ...updated, customer: prev.customer } : prev
        )

        // Update stat cards locally
        setStats((prev) => {
          const next = { ...prev }
          if (typeof changes.isDelevered === 'boolean' && changes.isDelevered !== order.isDelevered) {
            if (changes.isDelevered) {
              next.deliveredOrders += 1
              next.pendingOrders = Math.max(0, next.pendingOrders - 1)
            } else {
              next.deliveredOrders = Math.max(0, next.deliveredOrders - 1)
              next.pendingOrders += 1
            }
          }
          if (typeof changes.isPaid === 'boolean' && changes.isPaid !== order.isPaid) {
            const amount = Number(order.totalPrice) || 0
            if (changes.isPaid) {
              next.unpaidOrders = Math.max(0, next.unpaidOrders - 1)
              next.totalRevenue += amount
            } else {
              next.unpaidOrders += 1
              next.totalRevenue = Math.max(0, next.totalRevenue - amount)
            }
          }
          return next
        })
      }
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.message || 'Failed to update order status')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const hasFilters = Boolean(searchQuery.trim() || statusFilter !== 'ALL' || paymentFilter !== 'ALL')

  return (
    <section className="h-full col-span-10 min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Orders Management
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Track customer orders, payment status, and deliveries.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders(1, true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => setStatusFilter('ALL')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'ALL' ? 'ring-2 ring-slate-900 border-slate-200' : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Orders
              </span>
              <div className="p-2 bg-slate-50 rounded-xl text-slate-600">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900">{stats.totalOrders}</p>
            <p className="text-xs text-slate-500 mt-1">{stats.unpaidOrders} unpaid</p>
          </div>

          <div
            onClick={() => handleStatusCardClick('PENDING')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'PENDING'
              ? 'ring-2 ring-amber-500 border-amber-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Pending Delivery
              </span>
              <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-amber-600">{stats.pendingOrders}</p>
            <p className="text-xs text-amber-600 font-medium mt-1">Needs fulfillment</p>
          </div>

          <div
            onClick={() => handleStatusCardClick('DELIVERED')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'DELIVERED'
              ? 'ring-2 ring-emerald-500 border-emerald-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Delivered
              </span>
              <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-emerald-600">{stats.deliveredOrders}</p>
            <p className="text-xs text-emerald-600 font-medium mt-1">Completed orders</p>
          </div>

          <div
            onClick={() => handleStatusCardClick('PAID')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'PAID'
              ? 'ring-2 ring-indigo-500 border-indigo-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Paid Revenue
              </span>
              <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 truncate">
              {formatCurrency(stats.totalRevenue)}
            </p>
            <p className="text-xs text-slate-500 mt-1">From paid orders</p>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          {/* Toolbar */}
          <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Order History</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {orders.length}
                {filteredTotal > 0 ? ` of ${filteredTotal}` : ''} orders
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Search */}
              <div className="relative flex-1 min-w-[230px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, customer, SKU, city..."
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-2 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
              >
                <option value="ALL">All Status</option>
                <option value="PENDING">Pending Delivery</option>
                <option value="DELIVERED">Delivered</option>
                <option value="PAID">Paid</option>
                <option value="UNPAID">Unpaid</option>
              </select>

              {/* Payment type filter */}
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="py-2 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
              >
                <option value="ALL">All Payments</option>
                <option value="COD">COD</option>
                <option value="CARD">Card</option>
                <option value="UPI">UPI</option>
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Order</th>
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Items</th>
                  <th className="py-3.5 px-6">Payment</th>
                  <th className="py-3.5 px-6">Total</th>
                  <th className="py-3.5 px-6">Delivery</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-500">
                      <div className="inline-flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Loading orders...</span>
                      </div>
                    </td>
                  </tr>
                ) : error && orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center">
                      <p className="text-sm text-rose-600 mb-3">{error}</p>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="w-8 h-8 text-slate-300" />
                        <p className="font-medium text-slate-500">No orders found</p>
                        <p className="text-xs text-slate-400">
                          Try adjusting your search or filter criteria
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => {
                    const itemCount = Array.isArray(order.orderItems)
                      ? order.orderItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
                      : 0
                    const firstItem = order.orderItems?.[0]

                    return (
                      <tr key={order._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Order ID & Date */}
                        <td className="py-4 px-6">
                          <div className="flex flex-col">
                            <span className="font-mono text-xs font-bold text-slate-900">
                              #{order._id?.slice(-8).toUpperCase()}
                            </span>
                            <span className="text-xs text-slate-400 mt-0.5">
                              {formatDate(order.createdAt)}
                            </span>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="py-4 px-6">
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-slate-800 truncate">
                              {order.customer?.name || 'Customer'}
                            </span>
                            <span className="text-xs text-slate-400 truncate">
                              {order.customer?.email || order.shippingAddress?.city || '—'}
                            </span>
                          </div>
                        </td>

                        {/* Items */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2.5">
                            {firstItem?.image ? (
                              <img
                                src={firstItem.image}
                                alt={firstItem.name}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-slate-400" />
                              </div>
                            )}
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-slate-700">
                                {itemCount} {itemCount === 1 ? 'item' : 'items'}
                              </span>
                              <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                                {firstItem?.name || '—'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Payment */}
                        <td className="py-4 px-6">
                          <div className="flex flex-col gap-1 items-start">
                            <span className="text-xs font-semibold text-slate-700 uppercase">
                              {order.paymentType || '—'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${order.isPaid
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                            >
                              {order.isPaid ? 'Paid' : 'Unpaid'}
                            </span>
                          </div>
                        </td>

                        {/* Total */}
                        <td className="py-4 px-6 font-bold text-slate-900">
                          {formatCurrency(order.totalPrice)}
                        </td>

                        {/* Delivery Status */}
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${order.isDelevered
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${order.isDelevered ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                            />
                            {order.isDelevered ? 'Delivered' : 'Pending'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Fixed-height Infinite Scroll Sentinel */}
          {!isLoading && orders.length > 0 && (
            <div
              ref={loadMoreRef}
              style={{ overflowAnchor: 'none' }}
              className="h-16 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400"
            >
              {isFetchingMore && (
                <div className="inline-flex items-center gap-2 text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading more orders...</span>
                </div>
              )}

              {error && (
                <div className="inline-flex items-center gap-3">
                  <span className="text-rose-600">{error}</span>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!hasMore && !isFetchingMore && !error && <span>All orders loaded.</span>}
            </div>
          )}
        </div>
      </div>

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white z-10 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Order #{selectedOrder._id?.slice(-8).toUpperCase()}
                </h3>
                <p className="text-xs text-slate-400">
                  Placed on {formatDate(selectedOrder.createdAt)} · Full ID: {selectedOrder._id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer & Shipping */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-400">
                    <MapPin className="w-3.5 h-3.5" />
                    Shipping Address
                  </div>
                  <p className="text-sm font-semibold text-slate-800 pt-1">
                    {selectedOrder.customer?.name || 'Customer'}
                  </p>
                  {selectedOrder.customer?.email && (
                    <p className="text-xs text-slate-500">{selectedOrder.customer.email}</p>
                  )}
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city},{' '}
                    {selectedOrder.shippingAddress?.state} -{' '}
                    {selectedOrder.shippingAddress?.pincode}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-400">
                    <CreditCard className="w-3.5 h-3.5" />
                    Payment & Delivery
                  </div>
                  <p className="text-xs text-slate-600">
                    Method: <strong className="uppercase">{selectedOrder.paymentType}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Result: <strong>{selectedOrder.paymentResult || '—'}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Paid:{' '}
                    <strong className={selectedOrder.isPaid ? 'text-emerald-600' : 'text-rose-600'}>
                      {selectedOrder.isPaid
                        ? `Yes (${formatDate(selectedOrder.paidAt)})`
                        : 'No'}
                    </strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Delivered:{' '}
                    <strong
                      className={selectedOrder.isDelevered ? 'text-emerald-600' : 'text-amber-600'}
                    >
                      {selectedOrder.isDelevered
                        ? `Yes (${formatDate(selectedOrder.deleveredAt)})`
                        : 'Pending'}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Order Items
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                  {selectedOrder.orderItems?.map((item, idx) => (
                    <div key={`${item.sku}-${idx}`} className="p-3.5 flex items-center gap-3.5">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs font-mono text-slate-400">SKU: {item.sku}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-500">
                          {item.quantity} × {formatCurrency(item.price)}
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {formatCurrency(item.quantity * item.price)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Tax</span>
                  <span>{formatCurrency(selectedOrder.taxPrice)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span>{formatCurrency(selectedOrder.shippingCharge)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-slate-900 text-base pt-2 border-t border-slate-200">
                  <span>Total</span>
                  <span>{formatCurrency(selectedOrder.totalPrice)}</span>
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={updatingOrderId === selectedOrder._id}
                  onClick={() =>
                    handleStatusUpdate(selectedOrder, { isPaid: !selectedOrder.isPaid })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  {selectedOrder.isPaid ? 'Mark Unpaid' : 'Mark Paid'}
                </button>

                <button
                  type="button"
                  disabled={updatingOrderId === selectedOrder._id}
                  onClick={() =>
                    handleStatusUpdate(selectedOrder, {
                      isDelevered: !selectedOrder.isDelevered,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {updatingOrderId === selectedOrder._id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Truck className="w-3.5 h-3.5" />
                  )}
                  {selectedOrder.isDelevered ? 'Mark Pending' : 'Mark Delivered'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Orders
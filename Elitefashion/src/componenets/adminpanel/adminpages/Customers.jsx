import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpDown,
  Calendar,
  Eye,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useInView } from 'react-intersection-observer'
import { Api } from '../../../contex/Api'

const CUSTOMERS_ENDPOINT = '/api/customers/admin' // replace with your route
const PAGE_LIMIT = 10
const DEBOUNCE_MS = 350
const CURRENCY = '₹'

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

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const getGenderBadge = (gender) => {
  if (gender === 'MALE') return 'bg-sky-50 text-sky-700 border-sky-200'
  if (gender === 'FEMALE') return 'bg-pink-50 text-pink-700 border-pink-200'
  return 'bg-slate-50 text-slate-500 border-slate-200'
}

const Customers = () => {
  // Refs for race-free infinite scroll
  const pageRef = useRef(1)
  const isFetchingRef = useRef(false)
  const hasMoreRef = useRef(true)
  const requestIdRef = useRef(0)
  const customerIdsRef = useRef(new Set())

  // Filters & sort
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [genderFilter, setGenderFilter] = useState('ALL')
  const [orderFilter, setOrderFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('NEWEST')

  // Data & stats
  const [customers, setCustomers] = useState([])
  const [filteredTotal, setFilteredTotal] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    newThisMonth: 0,
    totalRevenue: 0,
  })

  // UI states
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [error, setError] = useState(null)
  const [selectedCustomer, setSelectedCustomer] = useState(null)

  // Debounce search input
  useEffect(() => {
    if (searchQuery === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  const fetchCustomers = useCallback(
    async (pageToFetch, isReset = false) => {
      if (!isReset && (isFetchingRef.current || !hasMoreRef.current)) return

      const requestId = ++requestIdRef.current
      isFetchingRef.current = true
      setError(null)

      if (isReset) {
        setIsLoading(true)
        setCustomers([])
        setFilteredTotal(0)
        customerIdsRef.current = new Set()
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
          sort: sortBy,
        }

        if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
        if (genderFilter !== 'ALL') params.gender = genderFilter
        if (orderFilter !== 'ALL') params.filter = orderFilter

        const response = await Api.query('/api/products/customers', params)
        if (requestId !== requestIdRef.current) return

        const payload = response.data || {}
        const items = Array.isArray(payload.data) ? payload.data : []

        if (payload.stats) {
          setStats({
            totalCustomers: Number(payload.stats.totalCustomers) || 0,
            activeCustomers: Number(payload.stats.activeCustomers) || 0,
            newThisMonth: Number(payload.stats.newThisMonth) || 0,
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
          customerIdsRef.current = new Set(items.map((c) => c._id).filter(Boolean))
          setCustomers(items)
          pageRef.current = pageToFetch
          hasMoreRef.current = nextHasMore
          setHasMore(nextHasMore)
        } else {
          const uniqueNew = items.filter((c) => !c._id || !customerIdsRef.current.has(c._id))
          uniqueNew.forEach((c) => c._id && customerIdsRef.current.add(c._id))

          if (uniqueNew.length > 0) {
            setCustomers((prev) => [...prev, ...uniqueNew])
          }

          // Stop immediately if backend returns 0 new unique records (prevents blink loops)
          const shouldContinue = uniqueNew.length > 0 && nextHasMore
          pageRef.current = pageToFetch
          hasMoreRef.current = shouldContinue
          setHasMore(shouldContinue)
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return
        console.error(err)
        setError('Failed to load customers. Please try again.')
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
    [debouncedSearch, genderFilter, orderFilter, sortBy]
  )

  // Initial load & reset whenever filters/sort change
  useEffect(() => {
    fetchCustomers(1, true)
  }, [fetchCustomers])

  // Infinite scroll sentinel observer
  const { ref: loadMoreRef } = useInView({
    rootMargin: '80px',
    threshold: 0,
    skip: !hasMore || isLoading || Boolean(error),
    onChange: (inView) => {
      if (inView && !isFetchingRef.current && hasMoreRef.current) {
        fetchCustomers(pageRef.current + 1, false)
      }
    },
  })

  const handleFilterCardClick = (target) => {
    setOrderFilter((prev) => (prev === target ? 'ALL' : target))
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setDebouncedSearch('')
    setGenderFilter('ALL')
    setOrderFilter('ALL')
    setSortBy('NEWEST')
  }

  const handleRetry = () => {
    const shouldReset = customers.length === 0
    hasMoreRef.current = true
    setHasMore(true)
    fetchCustomers(shouldReset ? 1 : pageRef.current + 1, shouldReset)
  }

  const hasFilters = Boolean(
    searchQuery.trim() || genderFilter !== 'ALL' || orderFilter !== 'ALL' || sortBy !== 'NEWEST'
  )

  return (
    <section className="h-full col-span-10 min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Customers
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              View customer profiles, addresses, order counts, and lifetime spending.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchCustomers(1, true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => setOrderFilter('ALL')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${orderFilter === 'ALL' ? 'ring-2 ring-slate-900 border-slate-200' : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Customers
              </span>
              <div className="p-2 bg-slate-50 rounded-xl text-slate-600">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900">{stats.totalCustomers}</p>
            <p className="text-xs text-slate-500 mt-1">Registered accounts</p>
          </div>

          <div
            onClick={() => handleFilterCardClick('WITH_ORDERS')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${orderFilter === 'WITH_ORDERS'
              ? 'ring-2 ring-emerald-500 border-emerald-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active Buyers
              </span>
              <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-emerald-600">{stats.activeCustomers}</p>
            <p className="text-xs text-emerald-600 font-medium mt-1">Placed ≥ 1 order</p>
          </div>

          <div
            onClick={() => handleFilterCardClick('NEW_THIS_MONTH')}
            className={`bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer ${orderFilter === 'NEW_THIS_MONTH'
              ? 'ring-2 ring-sky-500 border-sky-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                New This Month
              </span>
              <div className="p-2 bg-sky-50 rounded-xl text-sky-600">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-sky-600">{stats.newThisMonth}</p>
            <p className="text-xs text-slate-500 mt-1">Recent signups</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Customer Spend
              </span>
              <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 truncate">
              {formatCurrency(stats.totalRevenue)}
            </p>
            <p className="text-xs text-slate-500 mt-1">Total paid orders</p>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          {/* Toolbar */}
          <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Customer Directory</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {customers.length}
                {filteredTotal > 0 ? ` of ${filteredTotal}` : ''} customers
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
                  placeholder="Search name, email, city, state..."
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

              {/* Gender filter */}
              <select
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
                className="py-2 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
              >
                <option value="ALL">All Genders</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>

              {/* Order activity filter */}
              <select
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
                className="py-2 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
              >
                <option value="ALL">All Customers</option>
                <option value="WITH_ORDERS">With Orders</option>
                <option value="NO_ORDERS">No Orders</option>
                <option value="NEW_THIS_MONTH">New This Month</option>
              </select>

              {/* Sort */}
              <div className="relative inline-flex items-center">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="pl-3 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900 appearance-none cursor-pointer"
                >
                  <option value="NEWEST">Newest First</option>
                  <option value="OLDEST">Oldest First</option>
                  <option value="MOST_ORDERS">Most Orders</option>
                  <option value="HIGHEST_SPENT">Highest Spent</option>
                  <option value="NAME">Name (A–Z)</option>
                </select>
                <ArrowUpDown className="w-3.5 h-3.5 absolute right-2.5 text-slate-400 pointer-events-none" />
              </div>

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
            <table className="w-full text-left border-collapse min-w-[840px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Email & Gender</th>
                  <th className="py-3.5 px-6">Location</th>
                  <th className="py-3.5 px-6">Orders</th>
                  <th className="py-3.5 px-6">Total Spent</th>
                  <th className="py-3.5 px-6">Joined</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-500">
                      <div className="inline-flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Loading customers...</span>
                      </div>
                    </td>
                  </tr>
                ) : error && customers.length === 0 ? (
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
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="w-8 h-8 text-slate-300" />
                        <p className="font-medium text-slate-500">No customers found</p>
                        <p className="text-xs text-slate-400">
                          Try adjusting your search or filter criteria
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => {
                    const orderCount = Number(customer.totalOrders) || 0
                    const spent = Number(customer.totalSpent) || 0

                    return (
                      <tr key={customer._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Customer */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {getInitials(customer.name)}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-semibold text-slate-900 truncate">
                                {customer.name || 'Unnamed User'}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400">
                                ID: {customer._id?.slice(-8).toUpperCase() || '—'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Email & Gender */}
                        <td className="py-4 px-6">
                          <div className="flex flex-col gap-1 items-start min-w-0">
                            <span className="text-xs text-slate-700 truncate max-w-[200px]">
                              {customer.email || '—'}
                            </span>
                            {customer.gender && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getGenderBadge(
                                  customer.gender
                                )}`}
                              >
                                {customer.gender}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Location */}
                        <td className="py-4 px-6">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs font-medium text-slate-700">
                              {[customer.city, customer.state].filter(Boolean).join(', ') || '—'}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {customer.pincode ? `PIN: ${customer.pincode}` : ''}
                            </span>
                          </div>
                        </td>

                        {/* Orders */}
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${orderCount > 0
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}
                          >
                            <ShoppingBag className="w-3 h-3" />
                            {orderCount} {orderCount === 1 ? 'order' : 'orders'}
                          </span>
                        </td>

                        {/* Total Spent */}
                        <td className="py-4 px-6 font-bold text-slate-900">
                          {formatCurrency(spent)}
                        </td>

                        {/* Joined */}
                        <td className="py-4 px-6 text-xs text-slate-500">
                          {formatDate(customer.createdAt)}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(customer)}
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
          {!isLoading && customers.length > 0 && (
            <div
              ref={loadMoreRef}
              style={{ overflowAnchor: 'none' }}
              className="h-16 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400"
            >
              {isFetchingMore && (
                <div className="inline-flex items-center gap-2 text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading more customers...</span>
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

              {!hasMore && !isFetchingMore && !error && <span>All customers loaded.</span>}
            </div>
          )}
        </div>
      </div>

      {/* CUSTOMER DETAILS MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white z-10 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-slate-900 text-white text-sm font-bold flex items-center justify-center shrink-0">
                  {getInitials(selectedCustomer.name)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {selectedCustomer.name || 'Unnamed User'}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedCustomer._id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Profile Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-slate-700 truncate">
                    {selectedCustomer.email || '—'}
                  </span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 flex items-center gap-2.5">
                  <User className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-slate-700">{selectedCustomer.gender || '—'}</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-slate-700">
                    Joined {formatDate(selectedCustomer.createdAt)}
                  </span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 flex items-center gap-2.5">
                  <Package className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-slate-700">
                    Last order: {formatDate(selectedCustomer.lastOrderDate)}
                  </span>
                </div>
              </div>

              {/* Address */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-400">
                  <MapPin className="w-3.5 h-3.5" />
                  Address
                </div>
                <p className="text-xs text-slate-700 leading-relaxed pt-1">
                  {[
                    selectedCustomer.street,
                    selectedCustomer.city,
                    selectedCustomer.state,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                  {selectedCustomer.pincode ? ` - ${selectedCustomer.pincode}` : ''}
                </p>
              </div>

              {/* Spend Summary */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Total Orders
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {Number(selectedCustomer.totalOrders) || 0}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Lifetime Spend
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {formatCurrency(selectedCustomer.totalSpent)}
                  </p>
                </div>
              </div>

              {/* Optional Recent Orders */}
              {Array.isArray(selectedCustomer.recentOrders) &&
                selectedCustomer.recentOrders.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Recent Orders
                    </h4>
                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                      {selectedCustomer.recentOrders.map((order) => (
                        <div
                          key={order._id}
                          className="p-3.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-mono font-bold text-slate-900">
                              #{order._id?.slice(-8).toUpperCase()}
                            </p>
                            <p className="text-slate-400">{formatDate(order.createdAt)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-slate-900">
                              {formatCurrency(order.totalPrice)}
                            </p>
                            <p
                              className={
                                order.isDelevered ? 'text-emerald-600' : 'text-amber-600'
                              }
                            >
                              {order.isDelevered ? 'Delivered' : 'Pending'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Customers
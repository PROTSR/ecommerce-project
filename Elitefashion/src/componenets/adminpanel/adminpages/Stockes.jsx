import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Search,
  Plus,
  Minus,
  ArrowUpDown,
  Package,
  AlertTriangle,
  XCircle,
  RefreshCw,
  SlidersHorizontal,
  X,
  Box,
  Loader2,
} from 'lucide-react'
import { reStock, stockAnalytics } from '../../../contex/Api'

const LOW_STOCK_THRESHOLD = 5
const DEBOUNCE_MS = 350

const getStockStatus = (stock) => {
  if (stock <= 0) {
    return {
      label: 'Out of Stock',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      dotBg: 'bg-rose-500',
    }
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return {
      label: 'Low Stock',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      dotBg: 'bg-amber-500',
    }
  }
  return {
    label: 'Healthy',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotBg: 'bg-emerald-500',
  }
}

const Stockes = () => {
  const requestIdRef = useRef(0)

  const [products, setProducts] = useState([])
  const [totalSku, setTotalSku] = useState(0)
  const [filteredTotal, setFilteredTotal] = useState(0)
  const [totalUnits, setTotalUnits] = useState(0)
  const [lowStockCount, setLowStockCount] = useState(0)
  const [outOfStockCount, setOutOfStockCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('LOWEST_STOCK')
  const [currentPage, setCurrentPage] = useState(1)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [updatingSku, setUpdatingSku] = useState(null)

  // Custom Restock Modal State
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [customAmount, setCustomAmount] = useState(25)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Debounce search & reset to page 1
  useEffect(() => {
    if (searchQuery === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
      setCurrentPage(1)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  const fetchStockAnalytics = useCallback(async (search, sort, page, status) => {
    const requestId = ++requestIdRef.current
    setIsLoading(true)
    setError(null)

    try {
      const response = await stockAnalytics(search, sort, page, status)
      if (requestId !== requestIdRef.current) return

      if (response.status === 200) {
        const payload = response.data || {}
        setProducts(Array.isArray(payload.data) ? payload.data : [])
        setTotalSku(Number(payload.totalSku) || 0)
        setFilteredTotal(Number(payload.filteredTotal ?? payload.totalSku) || 0)
        setTotalUnits(Number(payload.totalStock) || 0)
        setLowStockCount(Number(payload.lowStockCount) || 0)
        setOutOfStockCount(Number(payload.outOfStockCount) || 0)
        setTotalPages(Number(payload.totalPages) || 0)
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      console.log(err)
      setError('Failed to load inventory data. Please try again.')
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  // Fetch whenever search, sort, status, or page changes
  useEffect(() => {
    fetchStockAnalytics(debouncedSearch, sortBy, currentPage, statusFilter)
  }, [debouncedSearch, sortBy, currentPage, statusFilter, fetchStockAnalytics])

  // Inline / modal stock adjustment (clamped at 0 so decrementing works)
  const handleRestock = (productSku, stock, amountToAdd = 25) => {
    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        if (product.sku === productSku) {
          const newStock = Math.max(0, Number(stock) + amountToAdd)
          return { ...product, stock: newStock }
        }
        return product
      })
    )
  }

  const openRestockModal = (product) => {
    setSelectedProduct(product)
    setCustomAmount(25)
    setIsModalOpen(true)
  }

  const handleStatusToggle = (targetStatus) => {
    setStatusFilter((prev) => (prev === targetStatus ? 'ALL' : targetStatus))
    setCurrentPage(1)
  }

  const handleSortChange = (e) => {
    setSortBy(e.target.value)
    setCurrentPage(1)
  }

  const handleReset = () => {
    setSearchQuery('')
    setDebouncedSearch('')
    setStatusFilter('ALL')
    setSortBy('LOWEST_STOCK')
    setCurrentPage(1)
  }

  const handleStockUpdate = async (sku, stock, id) => {
    setUpdatingSku(sku)
    try {
      const response = await reStock({ sku, stock: Number(stock) }, id)
      if (response.status === 200) {
        alert(response.data?.message || 'Stock updated')
        // Re-fetch so totalStock / lowStockCount / outOfStockCount stay accurate
        fetchStockAnalytics(debouncedSearch, sortBy, currentPage, statusFilter)
      }
    } catch (err) {
      console.log(err)
      alert(err?.response?.data?.message || 'Failed to update stock')
    } finally {
      setUpdatingSku(null)
    }
  }

  return (
    <div className="h-full col-span-10 min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Inventory & Stock Alerts
            </h1>
            <p className="text-slate-500 mt-1 text-sm sm:text-base font-normal">
              Monitor live stock counts, low inventory items, and stock replenishment.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-xs cursor-pointer"
              title="Reset filters and reload inventory"
            >
              <RefreshCw className="w-4 h-4" />
              Reset & Refresh
            </button>
          </div>
        </div>

        {/* STAT CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* Card 1: Total Inventory */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Inventory Items
              </span>
              <div className="p-2 bg-slate-50 rounded-xl text-slate-500">
                <Box className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {totalUnits.toLocaleString()}
              </span>
              <span className="text-lg font-bold text-slate-900">units</span>
            </div>
            <p className="text-sm text-slate-500 mt-2">
              Across {totalSku} active catalog variants
            </p>
          </div>

          {/* Card 2: Low Stock SKUs */}
          <div
            onClick={() => handleStatusToggle('LOW_STOCK')}
            className={`bg-white rounded-2xl p-6 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'LOW_STOCK'
              ? 'ring-2 ring-amber-500 border-amber-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Low Stock SKUs (≤5)
              </span>
              <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-amber-600">
                {lowStockCount}
              </span>
              <span className="text-lg font-bold text-amber-600">items</span>
            </div>
            <p className="text-sm font-medium text-amber-600 mt-2">
              Restock recommended soon
            </p>
          </div>

          {/* Card 3: Out of Stock SKUs */}
          <div
            onClick={() => handleStatusToggle('OUT_OF_STOCK')}
            className={`bg-white rounded-2xl p-6 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'OUT_OF_STOCK'
              ? 'ring-2 ring-rose-500 border-rose-200'
              : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Out of Stock SKUs
              </span>
              <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
                <XCircle className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-rose-600">
                {outOfStockCount}
              </span>
              <span className="text-lg font-bold text-rose-600">items</span>
            </div>
            <p className="text-sm font-medium text-rose-600 mt-2">
              Action required
            </p>
          </div>
        </div>

        {/* STOCK STATUS DETAILS TABLE CONTAINER */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          {/* SECTION CONTROLS / FILTER BAR */}
          <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Stock Status Details
                </h2>
                {statusFilter !== 'ALL' && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">Filtered by:</span>
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                      {statusFilter.replaceAll('_', ' ')}
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter('ALL')
                          setCurrentPage(1)
                        }}
                        className="hover:text-slate-900 ml-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  </div>
                )}
              </div>

              {/* Sorting and Search Toolbar */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Search Bar */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search product or SKU..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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

                {/* Sort Dropdown */}
                <div className="relative inline-flex items-center">
                  <SlidersHorizontal className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
                  <select
                    value={sortBy}
                    onChange={handleSortChange}
                    className="pl-8 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-all appearance-none cursor-pointer"
                  >
                    <option value="LOWEST_STOCK">Sorted by lowest stock</option>
                    <option value="HIGHEST_STOCK">Sorted by highest stock</option>
                    <option value="NAME">Sorted by name</option>
                    <option value="PRICE">Sorted by price</option>
                  </select>
                  <ArrowUpDown className="w-3.5 h-3.5 absolute right-3 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* TABLE SECTION */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-175">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Product</th>
                  <th className="py-3.5 px-6">SKU</th>
                  <th className="py-3.5 px-6">Price</th>
                  <th className="py-3.5 px-6">In Stock</th>
                  <th className="py-3.5 px-6">Stock Status</th>
                  <th className="py-3.5 px-6 text-right">Quick Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-slate-500">
                      <div className="inline-flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Loading inventory...</span>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <p className="text-sm text-rose-600 mb-3">{error}</p>
                      <button
                        type="button"
                        onClick={() =>
                          fetchStockAnalytics(debouncedSearch, sortBy, currentPage, statusFilter)
                        }
                        className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : products.length > 0 ? (
                  products.map((product, idx) => {
                    const status = getStockStatus(product.stock)
                    const isUpdating = updatingSku === product.sku

                    return (
                      <tr
                        key={product.sku || idx}
                        className="hover:bg-slate-50/70 transition-colors group"
                      >
                        {/* Product Info */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Package className="w-5 h-5 text-slate-400" />
                              )}
                            </div>
                            <span className="font-semibold text-slate-900 line-clamp-1">
                              {product.name}
                            </span>
                          </div>
                        </td>

                        {/* SKU */}
                        <td className="py-4 px-6 font-mono text-xs text-slate-400 font-medium">
                          {product.sku}
                        </td>

                        {/* Price */}
                        <td className="py-4 px-6 font-semibold text-slate-900">
                          {Number(product.price || 0).toFixed(2)}
                        </td>

                        {/* In Stock */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-bold text-base ${product.stock <= 0 ? 'text-rose-600' : 'text-slate-900'
                                }`}
                            >
                              {product.stock}
                            </span>

                            {/* Inline adjustment controls */}
                            <div className="inline-flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-1 ml-2">
                              <button
                                type="button"
                                onClick={() => handleRestock(product.sku, product.stock, -1)}
                                disabled={product.stock <= 0}
                                className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                title="Decrease by 1"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRestock(product.sku, product.stock, 1)}
                                className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                                title="Increase by 1"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Stock Status Badge */}
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${status.badgeBg}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dotBg}`} />
                            {status.label}
                          </span>
                        </td>

                        {/* Quick Restock Action Button */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openRestockModal(product)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Custom restock count"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                handleStockUpdate(product.sku, product.stock, product.id)
                              }
                              className="px-3.5 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-95 rounded-lg transition-all shadow-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isUpdating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                'Update'
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Box className="w-8 h-8 text-slate-300" />
                        <p className="font-medium text-slate-500">No inventory products found</p>
                        <p className="text-xs text-slate-400">
                          Try adjusting your filter or search criteria
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER / SUMMARY */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <div>
              Showing <span className="font-semibold text-slate-700">{products.length}</span> of{' '}
              <span className="font-semibold text-slate-700">{filteredTotal}</span> variants
            </div>

            {/* Pagination */}
            {totalPages > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() => setCurrentPage((prev) => prev - 1)}
                  className="px-3 py-1 rounded-md font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${currentPage === page
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage >= totalPages || totalPages === 0 || isLoading}
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                  className="px-3 py-1 rounded-md font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}

            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span> 0 Out of Stock
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> 1-5 Low Stock
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> &gt;5 Healthy
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOM RESTOCK MODAL */}
      {isModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Adjust Stock Level</h3>
                <p className="text-xs text-slate-500">{selectedProduct.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl flex justify-between items-center border border-slate-100">
                <div>
                  <div className="text-xs font-medium text-slate-400">Current Stock</div>
                  <div className="text-xl font-bold text-slate-800">
                    {selectedProduct.stock} units
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400">SKU</div>
                  <div className="text-xs font-mono font-semibold text-slate-600">
                    {selectedProduct.sku}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
                  Add / Remove Units
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setCustomAmount((prev) => Math.max(-selectedProduct.stock, prev - 5))
                    }
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(parseInt(e.target.value, 10) || 0)}
                    className="w-full text-center py-2 text-lg font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomAmount((prev) => prev + 5)}
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Preset quick buttons */}
              <div className="flex gap-2">
                {[10, 25, 50, 100].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCustomAmount(amt)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${customAmount === amt
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    +{amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleRestock(selectedProduct.sku, selectedProduct.stock, customAmount)
                  setIsModalOpen(false)
                }}
                className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Apply Restock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Stockes
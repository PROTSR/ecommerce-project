import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useInView } from 'react-intersection-observer'
import ProductTable from './admcomponents/ProductTable'
import { ThemData } from '../../../contex/Theme'
import { Api } from '../../../contex/Api'

const PAGE_LIMIT = 10
const DEBOUNCE_MS = 350
const DEFAULT_CATEGORIES = ['Jeans', 'Trousers', 'Shirts', 'Tshirts', 'Formal', 'Casuals']

const Productcrud = () => {
  const { categories = [] } = useContext(ThemData)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  // Refs for race-free infinite scroll
  const pageRef = useRef(1)
  const isFetchingRef = useRef(false)
  const hasMoreRef = useRef(true)
  const requestIdRef = useRef(0)
  const catalogIdsRef = useRef(new Set())

  // Filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedStock, setSelectedStock] = useState('')

  // Data & pagination state
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [error, setError] = useState(null)

  const categoryOptions = useMemo(() => {
    const names = categories
      .map((c) => (typeof c === 'string' ? c : c?.name))
      .filter(Boolean)
    return names.length > 0 ? Array.from(new Set(names)) : DEFAULT_CATEGORIES
  }, [categories])

  function handleOnclick() {
    inputRef.current?.focus()
  }

  // Debounce search input
  useEffect(() => {
    if (searchQuery === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  const fetchProducts = useCallback(
    async (pageToFetch, isReset = false) => {
      if (!isReset && (isFetchingRef.current || !hasMoreRef.current)) return

      const requestId = ++requestIdRef.current
      isFetchingRef.current = true
      setError(null)

      if (isReset) {
        setIsLoading(true)
        setProducts([])
        setTotal(0)
        catalogIdsRef.current = new Set()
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
        if (selectedCategory) params.category = selectedCategory
        if (selectedStock) params.stock = selectedStock

        // Replace with your exact route path for `adminProducts`
        const response = await Api.query('/api/products/admin-items', params)
        if (requestId !== requestIdRef.current) return

        const payload = response.data || {}
        const items = Array.isArray(payload.data) ? payload.data : []

        const nextHasMore =
          typeof payload.hasMore === 'boolean'
            ? payload.hasMore
            : typeof payload.totalPages === 'number'
              ? pageToFetch < payload.totalPages
              : typeof payload.total === 'number'
                ? pageToFetch * PAGE_LIMIT < payload.total
                : items.length === PAGE_LIMIT

        if (typeof payload.total === 'number') {
          setTotal(payload.total)
        }

        if (isReset) {
          catalogIdsRef.current = new Set(items.map((p) => p._id).filter(Boolean))
          setProducts(items)
          pageRef.current = pageToFetch
          hasMoreRef.current = nextHasMore
          setHasMore(nextHasMore)
        } else {
          const uniqueNew = items.filter((p) => !p._id || !catalogIdsRef.current.has(p._id))
          uniqueNew.forEach((p) => p._id && catalogIdsRef.current.add(p._id))

          if (uniqueNew.length > 0) {
            setProducts((prev) => [...prev, ...uniqueNew])
          }

          // Stop immediately if backend returned no new products (prevents loops)
          const shouldContinue = uniqueNew.length > 0 && nextHasMore
          pageRef.current = pageToFetch
          hasMoreRef.current = shouldContinue
          setHasMore(shouldContinue)
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return
        console.error(err)
        setError('Failed to load products. Please try again.')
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
    [debouncedSearch, selectedCategory, selectedStock]
  )

  // Initial load & reset to page 1 whenever filters change
  useEffect(() => {
    fetchProducts(1, true)
  }, [fetchProducts])

  // Infinite scroll sentinel observer
  const { ref: loadMoreRef } = useInView({
    rootMargin: '80px',
    threshold: 0,
    skip: !hasMore || isLoading || Boolean(error),
    onChange: (inView) => {
      if (inView && !isFetchingRef.current && hasMoreRef.current) {
        fetchProducts(pageRef.current + 1, false)
      }
    },
  })

  const handleResetFilters = () => {
    setSearchQuery('')
    setDebouncedSearch('')
    setSelectedCategory('')
    setSelectedStock('')
  }

  const handleRetry = () => {
    const shouldReset = products.length === 0
    hasMoreRef.current = true
    setHasMore(true)
    fetchProducts(shouldReset ? 1 : pageRef.current + 1, shouldReset)
  }

  // Remove deleted row locally to preserve scroll position
  const handleProductDeleted = (deletedId) => {
    if (products.length === 1 && hasMoreRef.current) {
      fetchProducts(1, true)
      return
    }
    catalogIdsRef.current.delete(deletedId)
    setProducts((prev) => prev.filter((p) => p._id !== deletedId))
    setTotal((prev) => Math.max(0, prev - 1))
  }

  const hasFilters = Boolean(searchQuery.trim() || selectedCategory || selectedStock)

  return (
    <section className="h-full bg-gray-100 col-span-10 px-8 py-8 flex flex-col gap-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Products Management</h1>
          <p className="text-xs text-gray-500 mt-1">
            Showing {products.length}
            {total > 0 ? ` of ${total}` : ''} products
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/productcrud/addproduct')}
          className="flex bg-black px-4 py-2 justify-center text-sm text-gray-100 h-9 items-center gap-2 font-bold rounded-xl hover:bg-gray-800 transition-colors cursor-pointer"
        >
          <Plus strokeWidth={3} size={14} />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap justify-between items-center bg-white py-4 px-4 rounded-2xl shadow-sm gap-4">
        <div className="flex flex-1 min-w-[220px] bg-gray-200 h-9 rounded-xl items-center pl-4 focus-within:bg-white focus-within:ring-2 focus-within:ring-gray-300 transition-all cursor-pointer">
          <Search size={18} onClick={handleOnclick} className="text-gray-500 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="outline-none w-full bg-transparent h-9 px-3 text-sm text-gray-700 placeholder-gray-400"
            placeholder="Filter products by name or SKU..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-gray-200 h-9 px-4 text-sm font-medium text-gray-700 rounded-xl outline-none cursor-pointer"
          >
            <option value="">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedStock}
            onChange={(e) => setSelectedStock(e.target.value)}
            className="bg-gray-200 h-9 px-4 text-sm font-medium text-gray-700 rounded-xl outline-none cursor-pointer"
          >
            <option value="">All Status</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-gray-600 hover:text-black rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X size={14} />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Product Table */}
      <ProductTable
        products={products}
        isLoading={isLoading}
        isFetchingMore={isFetchingMore}
        error={error}
        hasMore={hasMore}
        loadMoreRef={loadMoreRef}
        onDeleted={handleProductDeleted}
        onRetry={handleRetry}
      />
    </section>
  )
}

export default Productcrud
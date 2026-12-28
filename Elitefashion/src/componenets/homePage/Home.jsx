import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Loader2, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { useInView } from 'react-intersection-observer'
import Cart from '../smallcomp/Cart'
import Saleban from '../smallcomp/Saleban'
import Prodcart from '../smallcomp/Prodcart'
import Footer from './Footer'
import { ThemData } from '../../contex/Theme'
import { Api } from '../../contex/Api'

const PAGE_LIMIT = 10
const DEBOUNCE_MS = 350

const Home = () => {
  const {
    productData = [],
    categories = [],
    SIZES = [],
    COLORS = [],
    setProductData,
    setLoading
  } = useContext(ThemData)

  const navigate = useNavigate()
  const heroRef = useRef(null)

  // Refs for race-free pagination & infinite scroll
  const pageRef = useRef(1)
  const isFetchingRef = useRef(false)
  const hasMoreRef = useRef(true)
  const requestIdRef = useRef(0)
  const hasInitialLoadedRef = useRef(false)
  const catalogIdsRef = useRef(new Set())

  const [spotlightIndex, setSpotlightIndex] = useState(0)

  // Filter & Sort States
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedSize, setSelectedSize] = useState('ALL')
  const [selectedColor, setSelectedColor] = useState('ALL')
  const [maxPrice, setMaxPrice] = useState(null)
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState(null)
  const [sortBy, setSortBy] = useState('default')
  const [showFilters, setShowFilters] = useState(true)

  // Paginated Catalog States
  const [catalogProducts, setCatalogProducts] = useState([])
  const [hasMore, setHasMore] = useState(true)
  const [totalCount, setTotalCount] = useState(null)
  const [knownMaxPrice, setKnownMaxPrice] = useState(0)
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [fetchError, setFetchError] = useState(null)

  // Hero Spotlight Products (top 3 from initial load)
  const spotlightProducts = useMemo(() => productData.slice(0, 3), [productData])
  const activeSpotlight = spotlightProducts[spotlightIndex]

  // Debounce search input
  useEffect(() => {
    if (searchQuery === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedSearch])

  // Debounce max price slider
  useEffect(() => {
    if (maxPrice === debouncedMaxPrice) return
    const timer = setTimeout(() => {
      setDebouncedMaxPrice(maxPrice)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [maxPrice, debouncedMaxPrice])

  // Fetch filtered & paginated products from database
  const fetchCatalogPage = useCallback(
    async (pageToFetch, isReset = false) => {
      if (!isReset && (isFetchingRef.current || !hasMoreRef.current)) return

      const requestId = ++requestIdRef.current
      const isInitialMount = isReset && !hasInitialLoadedRef.current
      isFetchingRef.current = true
      setFetchError(null)

      if (isReset) {
        setIsLoadingCatalog(true)
        setCatalogProducts([])
        setTotalCount(null)
        catalogIdsRef.current = new Set()
        pageRef.current = 1
        hasMoreRef.current = true
        setHasMore(true)
      } else {
        setIsFetchingMore(true)
      }

      if (isInitialMount) {
        setLoading(true)
      }

      try {
        const params = {
          page: pageToFetch,
          limit: PAGE_LIMIT,
        }

        if (activeCategory !== 'ALL') params.category = activeCategory
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
        if (selectedSize !== 'ALL') params.size = selectedSize
        if (selectedColor !== 'ALL') params.color = selectedColor
        if (debouncedMaxPrice !== null) params.maxPrice = debouncedMaxPrice
        if (sortBy === 'price-asc' || sortBy === 'price-desc') params.sortBy = sortBy

        const response = await Api.query('/api/products/get', params)

        // Ignore stale responses if filters changed while request was in flight
        if (requestId !== requestIdRef.current) return

        const payload = response.data || {}
        const items = Array.isArray(payload.data) ? payload.data : []

        // Support common pagination metadata shapes from the backend
        const nextHasMore =
          typeof payload.hasMore === 'boolean'
            ? payload.hasMore
            : typeof payload.pagination?.hasMore === 'boolean'
              ? payload.pagination.hasMore
              : typeof payload.totalPages === 'number'
                ? pageToFetch < payload.totalPages
                : typeof payload.total === 'number'
                  ? pageToFetch * PAGE_LIMIT < payload.total
                  : items.length === PAGE_LIMIT

        const total =
          payload.total ??
          payload.pagination?.total ??
          payload.totalCount ??
          null

        setTotalCount(total)

        // Track highest seen price so dragging the slider never collapses its max
        let maxFound = 0
        items.forEach((prod) => {
          prod.size?.forEach((s) => {
            const p = Number(s.price)
            if (p > maxFound) maxFound = p
          })
        })
        const apiMax = Number(payload.maxPrice ?? payload.pagination?.maxPrice ?? 0)
        const observedMax = Math.ceil(Math.max(maxFound, apiMax))
        if (observedMax > 0) {
          setKnownMaxPrice((prev) => Math.max(prev, observedMax))
        }

        if (isReset) {
          catalogIdsRef.current = new Set(items.map((p) => p._id).filter(Boolean))
          setCatalogProducts(items)
          if (!hasInitialLoadedRef.current) {
            setProductData(items)
            hasInitialLoadedRef.current = true
          }
          pageRef.current = pageToFetch
          hasMoreRef.current = nextHasMore
          setHasMore(nextHasMore)
        } else {
          const uniqueNew = items.filter((p) => !p._id || !catalogIdsRef.current.has(p._id))
          uniqueNew.forEach((p) => p._id && catalogIdsRef.current.add(p._id))

          if (uniqueNew.length > 0) {
            setCatalogProducts((prev) => [...prev, ...uniqueNew])
          }

          // Stop immediately if backend returned 0 new unique products (kills endless loops)
          const shouldContinue = uniqueNew.length > 0 && nextHasMore
          pageRef.current = pageToFetch
          hasMoreRef.current = shouldContinue
          setHasMore(shouldContinue)
        }
      } catch (error) {
        if (requestId === requestIdRef.current) {
          console.log(error)
          setFetchError('Failed to load products. Please try again.')
          hasMoreRef.current = false
          setHasMore(false)
        }
      } finally {
        if (requestId === requestIdRef.current) {
          if (isInitialMount) {
            setLoading(false)
          }
          isFetchingRef.current = false
          setIsLoadingCatalog(false)
          setIsFetchingMore(false)
        }
      }
    },
    [
      activeCategory,
      debouncedSearch,
      selectedSize,
      selectedColor,
      debouncedMaxPrice,
      sortBy,
      setLoading,
      setProductData,
    ]
  )

  // Initial load & re-fetch from page 1 whenever filters or sort change
  useEffect(() => {
    fetchCatalogPage(1, true)
  }, [fetchCatalogPage])

  // Infinite scroll trigger using react-intersection-observer
  const { ref: loadMoreRef } = useInView({
    rootMargin: '80px',
    threshold: 0,
    // Do NOT include isFetchingMore here — prevents re-observe blink/infinite loops
    skip: !hasMore || isLoadingCatalog || Boolean(fetchError),
    onChange: (inView) => {
      if (inView && !isFetchingRef.current && hasMoreRef.current) {
        fetchCatalogPage(pageRef.current + 1, false)
      }
    },
  })

  useEffect(() => {
    if (spotlightProducts.length <= 1) return
    const interval = setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightProducts.length)
    }, 4000)
    return () => clearInterval(interval)
  }, [spotlightProducts.length])

  // Scroll-linked parallax for the hero section
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '22%'])
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.05, 1.18])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.15])

  // Stagger choreography for hero text
  const heroContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.12, delayChildren: 0.1 },
    },
  }

  const heroItem = {
    hidden: { opacity: 0, y: 28 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
    },
  }

  // Build category tabs from Theme.jsx categories
  const filterTabs = useMemo(() => {
    const names = categories
      .map((c) => (typeof c === 'string' ? c.toUpperCase() : c?.name?.toUpperCase()))
      .filter(Boolean)
    return ['ALL', ...Array.from(new Set(names))]
  }, [categories])

  // Merge SIZES & COLORS from Theme.jsx with values seen in loaded products
  const { availableSizes, availableColors } = useMemo(() => {
    const sizeSet = new Set(SIZES)
    const colorSet = new Set(COLORS)

    const collectFrom = (list) => {
      list.forEach((prod) => {
        prod.size?.forEach((s) => {
          if (s.size) sizeSet.add(s.size)
          s.color?.forEach((c) => {
            if (Array.isArray(c.color)) {
              c.color.forEach((col) => col && colorSet.add(col))
            } else if (c.color) {
              colorSet.add(c.color)
            }
          })
        })
      })
    }

    collectFrom(productData)
    collectFrom(catalogProducts)

    return {
      availableSizes: Array.from(sizeSet),
      availableColors: Array.from(colorSet),
    }
  }, [productData, catalogProducts, SIZES, COLORS])

  const highestPrice = knownMaxPrice || 1000

  const hasActiveFilters =
    activeCategory !== 'ALL' ||
    searchQuery.trim() !== '' ||
    selectedSize !== 'ALL' ||
    selectedColor !== 'ALL' ||
    maxPrice !== null ||
    sortBy !== 'default'

  const resetFilters = () => {
    setActiveCategory('ALL')
    setSearchQuery('')
    setDebouncedSearch('')
    setSelectedSize('ALL')
    setSelectedColor('ALL')
    setMaxPrice(null)
    setDebouncedMaxPrice(null)
    setSortBy('default')
  }

  const handleRetry = () => {
    const shouldReset = catalogProducts.length === 0
    hasMoreRef.current = true
    setHasMore(true)
    fetchCatalogPage(shouldReset ? 1 : pageRef.current + 1, shouldReset)
  }

  const scrollToCatalog = () => {
    document.getElementById('catalog-section')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  const handleCategoryPick = (catName) => {
    setActiveCategory(catName.toUpperCase())
    scrollToCatalog()
  }

  return (
    <main className="w-full bg-zinc-50 text-zinc-950 font-sans">
      {/* 1. Framer Motion Parallax Editorial Hero */}
      <section
        ref={heroRef}
        className="relative w-full min-h-145 md:min-h-170 flex flex-col justify-between overflow-hidden bg-zinc-950"
      >
        {/* Scroll-Parallax Background Image */}
        <motion.img
          style={{ y: bgY, scale: bgScale }}
          src="https://img.magnific.com/free-photo/stunning-barefooted-woman-trendy-fur-coat-dancing-laughing-photoshoot_197531-7073.jpg?semt=ais_hybrid&w=740&q=80"
          alt="Fashion Hero"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-85 will-change-transform"
        />

        {/* Ambient Floating Glow Orbs */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.4, 0.25] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-purple-700/40 blur-3xl pointer-events-none"
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-12 right-12 w-80 h-80 rounded-full bg-amber-400/20 blur-3xl pointer-events-none"
        />

        {/* Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/60 to-zinc-950/25" />

        {/* Main Hero Content */}
        <motion.div
          style={{ opacity: contentOpacity }}
          className="relative z-10 max-w-7xl mx-auto w-full flex-1 px-6 md:px-12 py-16 flex flex-col lg:flex-row items-center justify-between gap-12"
        >
          {/* Left Copy (Staggered Entrance) */}
          <motion.div
            variants={heroContainer}
            initial="hidden"
            animate="visible"
            className="max-w-xl flex flex-col items-start gap-5"
          >
            <motion.span
              variants={heroItem}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest bg-white/10 text-purple-200 backdrop-blur-md border border-white/20"
            >
              <Sparkles size={13} className="text-amber-300 animate-pulse" />
              <span>New Season Collection 2026</span>
            </motion.span>

            <motion.h1
              variants={heroItem}
              className="text-4xl sm:text-5xl md:text-6xl font-serif font-medium tracking-tight text-white leading-[1.06]"
            >
              Where Fashion <br />
              <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-fuchsia-200 to-amber-200">
                Meets Freedom
              </span>
            </motion.h1>

            <motion.p
              variants={heroItem}
              className="text-base md:text-lg text-zinc-300 max-w-md leading-relaxed"
            >
              Get ready to turn heads with curated essentials and statement
              pieces that speak louder than words.
            </motion.p>

            <motion.div
              variants={heroItem}
              className="flex flex-wrap items-center gap-4 pt-1"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={scrollToCatalog}
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-purple-700 hover:bg-purple-600 text-white text-sm font-semibold shadow-xl shadow-purple-950/50 transition-colors cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1.5"
                />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => handleCategoryPick('FORMAL')}
                className="inline-flex items-center px-6 py-3.5 rounded-full border border-white/25 bg-white/5 hover:bg-white/15 text-white text-sm font-medium backdrop-blur-sm transition-colors cursor-pointer"
              >
                Explore Formal
              </motion.button>
            </motion.div>
          </motion.div>

          {/* Right Floating & Cross-Fading Spotlight Card */}
          {activeSpotlight && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: [0, -8, 0] }}
              transition={{
                opacity: { duration: 0.8, delay: 0.35 },
                y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="hidden lg:block"
            >
              <div className="w-72 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl p-3.5 shadow-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSpotlight._id || spotlightIndex}
                    initial={{ opacity: 0, y: 12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.97 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{ scale: 1.02 }}
                    onClick={() =>
                      navigate(`/product/${activeSpotlight._id}`, {
                        state: { productDetails: activeSpotlight },
                      })
                    }
                    className="group cursor-pointer"
                  >
                    <div className="relative rounded-xl overflow-hidden bg-zinc-900">
                      <img
                        src={activeSpotlight.images?.[0]}
                        alt={activeSpotlight.name}
                        className="w-full aspect-[3/4] object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-zinc-950/80 text-amber-300 backdrop-blur-sm">
                        Trending Piece
                      </span>
                    </div>

                    <div className="pt-3 px-1 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <p className="font-serif text-sm truncate group-hover:text-purple-200 transition-colors">
                          {activeSpotlight.name}
                        </p>
                        <p className="font-mono text-xs text-purple-300 mt-0.5">
                          {Number(activeSpotlight.size?.[0]?.price ?? 0).toFixed(2)}
                        </p>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-white text-zinc-950 flex items-center justify-center shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                        <ArrowRight size={14} />
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Slide indicator dots */}
                {spotlightProducts.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5 mt-3">
                    {spotlightProducts.map((item, idx) => (
                      <button
                        key={item._id || idx}
                        type="button"
                        aria-label={`Show spotlight ${idx + 1}`}
                        onClick={() => setSpotlightIndex(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === spotlightIndex
                            ? 'w-5 bg-purple-400'
                            : 'w-1.5 bg-white/30 hover:bg-white/60'
                          }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Bottom Infinite Scrolling Marquee Strip */}
        <div className="relative z-10 w-full border-t border-white/10 bg-zinc-950/60 backdrop-blur-md py-3 overflow-hidden">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className="flex w-max items-center gap-8 text-[11px] font-semibold uppercase tracking-[0.25em] text-zinc-300"
          >
            {[1, 2].map((copy) => (
              <div key={copy} className="flex items-center gap-8">
                <span>New Season Arrivals</span>
                <span className="text-purple-400">✦</span>
                <span>Curated Essentials</span>
                <span className="text-purple-400">✦</span>
                <span>Tailored Formalwear</span>
                <span className="text-purple-400">✦</span>
                <span>Premium Fabrics</span>
                <span className="text-purple-400">✦</span>
                <span>Winter Collection 2026</span>
                <span className="text-purple-400">✦</span>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                Browse Collections
              </span>
              <h2 className="text-2xl md:text-3xl font-serif tracking-tight text-zinc-950 mt-1">
                Featured Categories
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 md:gap-4">
            {categories.map((item, idx) =>
              typeof item === 'string' ? (
                <motion.button
                  key={item}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleCategoryPick(item)}
                  className="group flex flex-col items-center justify-center p-5 rounded-xl border border-zinc-200 bg-white hover:border-purple-700 hover:bg-purple-50/40 transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold tracking-wider uppercase text-zinc-900 group-hover:text-purple-700">
                    {item}
                  </span>
                </motion.button>
              ) : (
                <Cart
                  name={item.name}
                  img={item.imageUrl}
                  key={item._id || idx}
                />
              )
            )}
          </div>
        </section>
      )}

      {/* 3. Sales Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Saleban />
      </div>

      {/* 4. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8 pb-4 border-b border-zinc-200">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
              Just Dropped
            </span>
            <h2 className="text-2xl md:text-3xl font-serif tracking-tight text-zinc-950 mt-1">
              New Arrivals
            </h2>
          </div>
          <span className="text-xs font-medium text-zinc-500">
            {productData.length} items available
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {productData.map((prod, idx) => (
            <Prodcart product={prod} key={prod._id || idx} />
          ))}
        </div>
      </section>

      {/* 5. Match The Mood (Modern Bento Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-lg mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
            Curated Edits
          </span>
          <h2 className="text-2xl md:text-3xl font-serif tracking-tight text-zinc-950 mt-1">
            Match The Mood
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:h-[520px]">
          {/* Formal Wear */}
          <div className="group relative md:col-span-4 min-h-[280px] rounded-2xl overflow-hidden bg-zinc-200 border border-zinc-200">
            <div className="absolute inset-0 bg-[url('/img3.jpg')] bg-cover bg-center transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent" />
            <div className="relative z-10 h-full p-6 flex flex-col justify-end">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-purple-300">
                Tailored
              </span>
              <h3 className="text-2xl font-serif text-white mt-0.5">
                Formal <span className="text-amber-300">Wear</span>
              </h3>
            </div>
          </div>

          {/* Center Stacked Cards */}
          <div className="md:col-span-4 grid grid-rows-2 gap-4 min-h-[380px] md:min-h-0">
            <div className="group relative rounded-2xl overflow-hidden bg-zinc-200 border border-zinc-200">
              <div className="absolute inset-0 bg-[url('https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQO9rriULvLV5e5U3v6GIyC14yXmJnePEk00nibtlrz4A&s')] bg-cover bg-center transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent" />
              <div className="relative z-10 h-full p-6 flex flex-col justify-end">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-purple-300">
                  Everyday
                </span>
                <h3 className="text-2xl font-serif text-white mt-0.5">
                  Basics <span className="text-amber-300">Wear</span>
                </h3>
              </div>
            </div>

            <div className="group relative rounded-2xl overflow-hidden bg-zinc-200 border border-zinc-200">
              <div className="absolute inset-0 bg-[url('/im2.jpg')] bg-cover bg-center transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent" />
              <div className="relative z-10 h-full p-6 flex flex-col justify-end">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-purple-300">
                  Limited
                </span>
                <h3 className="text-2xl font-serif text-white mt-0.5">
                  Luxury <span className="text-amber-300">Curated</span>
                </h3>
              </div>
            </div>
          </div>

          {/* Trending */}
          <div className="group relative md:col-span-4 min-h-[280px] rounded-2xl overflow-hidden bg-zinc-200 border border-zinc-200">
            <div className="absolute inset-0 bg-[url('/img3.jpg')] bg-cover bg-center transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent" />
            <div className="relative z-10 h-full p-6 flex flex-col justify-end">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-purple-300">
                Most Popular
              </span>
              <h3 className="text-2xl font-serif text-amber-300 mt-0.5">
                Trending
              </h3>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Filterable Infinite-Scroll Catalog Section */}
      <section
        id="catalog-section"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col gap-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
              Explore Everything
            </span>
            <h2 className="text-2xl md:text-3xl font-serif tracking-tight text-zinc-950 mt-1">
              Shop Our Collection
            </h2>
          </div>

          {/* Category Filter Pills + Filter Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {filterTabs.map((tab) => {
              const isActive = activeCategory === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCategory(tab)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase transition-all cursor-pointer ${isActive
                      ? 'bg-zinc-950 text-white shadow-sm'
                      : 'bg-white border border-zinc-200 text-zinc-700 hover:border-purple-700 hover:text-purple-700'
                    }`}
                >
                  {tab}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-zinc-200 bg-white text-zinc-800 hover:border-purple-700 hover:text-purple-700 transition-colors cursor-pointer"
            >
              <SlidersHorizontal size={14} />
              <span>{showFilters ? 'Hide Filters' : 'Filters'}</span>
            </button>
          </div>
        </div>

        {/* Search, Size, Color, Max Price & Sort Bar */}
        {showFilters && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            {/* Search */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Search
              </label>
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 text-sm bg-zinc-50 focus:bg-white focus:outline-none focus:border-purple-700"
                />
              </div>
            </div>

            {/* Size */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Size
              </label>
              <select
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm bg-zinc-50 focus:bg-white focus:outline-none focus:border-purple-700 cursor-pointer"
              >
                <option value="ALL">All Sizes</option>
                {availableSizes.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>

            {/* Color */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Color
              </label>
              <select
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm bg-zinc-50 focus:bg-white focus:outline-none focus:border-purple-700 cursor-pointer"
              >
                <option value="ALL">All Colors</option>
                {availableColors.map((col, i) => (
                  <option key={i} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>

            {/* Max Price Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <span>Max Price</span>
                <span className="font-mono text-purple-700">
                  {maxPrice === null ? 'Any' : `Up to ${maxPrice}`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={highestPrice}
                value={maxPrice ?? highestPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-purple-700 cursor-pointer h-9"
              />
            </div>

            {/* Sort By */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm bg-zinc-50 focus:bg-white focus:outline-none focus:border-purple-700 cursor-pointer"
              >
                <option value="default">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        )}

        {/* Active Result Count & Clear Filters */}
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            Showing <strong className="text-zinc-900">{catalogProducts.length}</strong>
            {totalCount !== null ? ` of ${totalCount}` : ''} products
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-purple-700 font-semibold hover:underline cursor-pointer"
            >
              <X size={14} />
              Clear all filters
            </button>
          )}
        </div>

        {/* Product Grid */}
        {isLoadingCatalog ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-white">
            <Loader2 size={24} className="animate-spin text-purple-700" />
            <p className="text-sm text-zinc-500">Loading products...</p>
          </div>
        ) : fetchError && catalogProducts.length === 0 ? (
          <div className="py-16 text-center rounded-xl border border-dashed border-red-200 bg-white flex flex-col items-center gap-3">
            <p className="text-sm text-red-600">{fetchError}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : catalogProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {catalogProducts.map((prod, idx) => (
                <Prodcart product={prod} key={prod._id || idx} />
              ))}
            </div>

            {/* Fixed-height Infinite Scroll Sentinel / Status */}
            <div
              ref={loadMoreRef}
              style={{ overflowAnchor: 'none' }}
              className="h-20 flex flex-col items-center justify-center gap-2"
            >
              {isFetchingMore && (
                <div className="inline-flex items-center gap-2 text-sm text-zinc-500">
                  <Loader2 size={18} className="animate-spin text-purple-700" />
                  <span>Loading more products...</span>
                </div>
              )}

              {fetchError && (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-xs text-red-600">{fetchError}</p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="px-4 py-1.5 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!hasMore && !isFetchingMore && !fetchError && (
                <p className="text-xs text-zinc-400">
                  You&apos;ve reached the end of the collection.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="py-16 text-center rounded-xl border border-dashed border-zinc-300 bg-white flex flex-col items-center gap-3">
            <p className="text-sm text-zinc-500">
              No products match your selected filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </section>

      <Footer />
    </main>
  )
}

export default Home
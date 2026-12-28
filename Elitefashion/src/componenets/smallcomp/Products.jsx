import React, { useCallback, useContext, useEffect, useRef, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useInView } from 'react-intersection-observer'
import { ThemData } from '../../contex/Theme'
import SimilarCategoryProducts from './similarProductCarousel'
import { similarProducts } from '../../contex/Api'

const PAGE_LIMIT = 8

const Products = () => {
  const { setCartItems } = useContext(ThemData)
  const topRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()

  const productDetail = location.state?.productDetails

  // All hooks MUST stay above any early return
  const [activeProduct, setActiveProduct] = useState(productDetail || null)
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0)
  const [selectedColorIndex, setSelectedColorIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)

  const [relatedProducts, setRelatedProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState(null)

  // Refs for race-free cursor pagination & deduplication
  const isFetchingRef = useRef(false)
  const hasMoreRef = useRef(true)
  const lastIdRef = useRef(null)
  const seenIdsRef = useRef(new Set())
  const activeDetailIdRef = useRef(null)

  // Reset state whenever the navigated product changes
  useEffect(() => {
    const newId = productDetail?._id || null
    if (activeDetailIdRef.current === newId) return

    activeDetailIdRef.current = newId
    setActiveProduct(productDetail || null)
    setSelectedSizeIndex(0)
    setSelectedColorIndex(0)
    setQuantity(1)

    setRelatedProducts([])
    setError(null)
    setLoading(false)
    setHasMore(Boolean(productDetail))

    isFetchingRef.current = false
    hasMoreRef.current = Boolean(productDetail)
    lastIdRef.current = null
    seenIdsRef.current = new Set(newId ? [newId] : [])
  }, [productDetail])

  const loadMore = useCallback(async () => {
    if (!productDetail || isFetchingRef.current || !hasMoreRef.current) return

    const requestForId = productDetail._id
    isFetchingRef.current = true
    setLoading(true)
    setError(null)

    try {
      const response = await similarProducts(productDetail.category, lastIdRef.current)

      // Ignore stale response if user switched to a different product
      if (activeDetailIdRef.current !== requestForId) return

      const items = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : []

      // Deduplicate and exclude current product
      const uniqueNew = items.filter(
        (item) => item?._id && !seenIdsRef.current.has(item._id)
      )
      uniqueNew.forEach((item) => seenIdsRef.current.add(item._id))

      if (uniqueNew.length > 0) {
        setRelatedProducts((prev) => [...prev, ...uniqueNew])
        lastIdRef.current = items[items.length - 1]?._id || lastIdRef.current
      }

      // Stop immediately if fewer than PAGE_LIMIT items OR 0 new unique items arrived
      const shouldContinue = uniqueNew.length > 0 && items.length >= PAGE_LIMIT
      hasMoreRef.current = shouldContinue
      setHasMore(shouldContinue)
    } catch (e) {
      if (activeDetailIdRef.current === requestForId) {
        console.error(e)
        setError('Failed to load similar products')
        toast.error('Failed to load similar products')
        hasMoreRef.current = false
        setHasMore(false)
      }
    } finally {
      if (activeDetailIdRef.current === requestForId) {
        isFetchingRef.current = false
        setLoading(false)
      }
    }
  }, [productDetail])

  // Infinite scroll trigger (do NOT include `loading` in `skip` — prevents endless loops)
  const { ref } = useInView({
    rootMargin: '120px',
    threshold: 0,
    skip: !productDetail || !hasMore || Boolean(error),
    onChange: (inView) => {
      if (inView && !isFetchingRef.current && hasMoreRef.current) {
        loadMore()
      }
    },
  })

  if (!productDetail || !activeProduct) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-4">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Product Not Found</h2>
        <p className="text-gray-600 mb-6">No product data was passed to this page.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 bg-purple-700 text-white px-5 py-2.5 rounded-lg hover:bg-purple-800 transition-colors cursor-pointer"
        >
          <ArrowLeft size={18} /> Back to Products
        </button>
      </div>
    )
  }

  const sizes = Array.isArray(activeProduct.size) ? activeProduct.size : []
  const sizeObj = sizes[selectedSizeIndex] || sizes[0]
  const currentPrice = sizeObj?.price
  const currentColors = Array.isArray(sizeObj?.color) ? sizeObj.color : []
  const selectColor = currentColors[selectedColorIndex] || currentColors[0]

  const updateQuantity = (delta) => {
    setQuantity((prev) => Math.max(1, prev + delta))
  }

  const handleSelectProduct = (selectedItem) => {
    setActiveProduct(selectedItem)
    setSelectedSizeIndex(0)
    setSelectedColorIndex(0)
    setQuantity(1)
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const cartHandler = () => {
    if (!sizeObj || !selectColor) {
      toast.error('Please select a valid size and color')
      return
    }

    const newCart = {
      name: activeProduct.name || '',
      price: sizeObj.price,
      image: activeProduct.images?.[0],
      size: sizeObj.size,
      color: selectColor.color,
      quantity,
      sku: selectColor.sku,
    }

    setCartItems((prev) => {
      const existSameItem = prev.findIndex((item) => item.sku === newCart.sku)
      if (existSameItem > -1) {
        const updatedCart = [...prev]
        updatedCart[existSameItem] = {
          ...updatedCart[existSameItem],
          quantity: updatedCart[existSameItem].quantity + newCart.quantity,
        }
        return updatedCart
      }
      return [...prev, newCart]
    })

    toast.success('Product added to cart')
  }

  return (
    <section
      ref={topRef}
      className="scroll-mt-20 max-w-6xl mx-auto px-4 py-6 md:px-8 md:py-10 font-sans text-zinc-950 flex flex-col gap-6"
    >
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md border border-zinc-200 bg-white text-zinc-950 text-sm font-semibold hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700 transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 rounded-lg border border-zinc-200 bg-white overflow-hidden">
        <div className="md:col-span-6 bg-zinc-100 p-6 md:p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-zinc-200">
          <div className="w-full max-w-md rounded-lg overflow-hidden border border-zinc-200 bg-white">
            <img
              src={activeProduct.images?.[0]}
              alt={activeProduct.name}
              className="w-full aspect-[3/4] object-cover block"
            />
          </div>
        </div>

        <div className="md:col-span-6 p-6 md:p-10 flex flex-col justify-between gap-8">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 pb-6 border-b border-zinc-200">
              <h1 className="text-3xl md:text-4xl font-serif tracking-tight text-zinc-950">
                {activeProduct.name}
              </h1>
              <span className="text-2xl font-semibold font-mono text-purple-700 tabular-nums">
                {currentPrice}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Sizes :
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {sizes.map((item, idx) => (
                  <button
                    key={item.size || idx}
                    type="button"
                    className={`inline-flex items-center justify-center min-w-[44px] h-10 px-3.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${selectedSizeIndex === idx
                        ? 'border-purple-700 bg-purple-700 text-white'
                        : 'border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400 hover:bg-zinc-100'
                      }`}
                    onClick={() => {
                      setSelectedSizeIndex(idx)
                      setSelectedColorIndex(0)
                    }}
                  >
                    {item.size}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Colors :
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {currentColors.map((item, idx) => (
                  <button
                    key={item.sku || idx}
                    type="button"
                    className={`inline-flex items-center justify-center min-w-[44px] h-10 px-3.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${selectedColorIndex === idx
                        ? 'border-purple-700 bg-purple-700 text-white'
                        : 'border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400 hover:bg-zinc-100'
                      }`}
                    onClick={() => setSelectedColorIndex(idx)}
                  >
                    {Array.isArray(item.color) ? item.color.join(', ') : item.color}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <div className="inline-flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-md border border-zinc-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    className="inline-flex items-center justify-center w-10 h-10 text-zinc-600 hover:bg-zinc-100 transition-colors font-semibold text-base cursor-pointer"
                    onClick={() => updateQuantity(-1)}
                  >
                    -
                  </button>
                  <div className="w-12 h-10 border-x border-zinc-200 bg-white flex items-center justify-center font-mono text-sm font-medium text-zinc-950 tabular-nums">
                    {quantity}
                  </div>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center w-10 h-10 text-zinc-950 hover:bg-zinc-100 hover:text-purple-700 transition-colors font-semibold text-base cursor-pointer"
                    onClick={() => updateQuantity(1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Description
              </span>
              <p className="text-sm leading-relaxed text-zinc-600 max-w-prose">
                {activeProduct.description}
              </p>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={cartHandler}
              className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-md bg-zinc-900 text-white text-sm font-semibold hover:bg-purple-700 active:bg-purple-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700 transition-colors cursor-pointer"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>

      {/* Similar Category Products */}
      <SimilarCategoryProducts
        currentProduct={activeProduct}
        products={relatedProducts}
        onSelectProduct={handleSelectProduct}
      />

      {/* Fixed-height Infinite Scroll Sentinel */}
      <div
        ref={ref}
        style={{ overflowAnchor: 'none' }}
        className="h-16 flex items-center justify-center text-xs text-zinc-500"
      >
        {loading && <p>Loading similar products...</p>}
        {error && <p className="text-red-600">{error}</p>}
        {!hasMore && !loading && !error && <p>No more similar products.</p>}
      </div>

      <Toaster />
    </section>
  )
}

export default Products
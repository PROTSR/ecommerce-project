import React, { useContext, useEffect, useState, useRef } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ThemData } from '../../contex/Theme'
import SimilarCategoryProducts from './similarProductCarousel'
import { useInView } from 'react-intersection-observer'
import { similarProducts } from '../../contex/Api'

const Products = () => {
  const { cartItems, setCartItems, products: allProducts = [] } = useContext(ThemData)
  const topRef = useRef(null)
  const [error, setError] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { ref, inView } = useInView({ rootMargin: '200px' })
  const [relatedProducts, setRelatedProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  useEffect(() => {
    if (inView && hasMore && !loading) (
      loadMore()
    )
  }, [inView, hasMore, loading])
  const productDetail = location.state?.productDetails
  if (!productDetail) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-4">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Product Not Found</h2>
        <p className="text-gray-600 mb-6">No product data was passed to this page.</p>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 bg-purple-700 text-white px-5 py-2.5 rounded-lg hover:bg-purple-800 transition-colors"
        >
          <ArrowLeft size={18} /> Back to Products
        </button>
      </div>
    )
  }
  const [activeProduct, setActiveProduct] = useState(productDetail)
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0)
  const [selectedColorIndex, setSelectedColorIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const sizeObj = activeProduct.size[selectedSizeIndex] || activeProduct.size[0]
  const currentPrice = sizeObj?.price
  const currentcolors = sizeObj?.color || []
  const selectColor = currentcolors[selectedColorIndex] || currentcolors[0]


  async function loadMore() {
    setLoading(true)
    try {
      const lastId = relatedProducts[relatedProducts.length - 1]?._id
      const category = productDetail.category

      const response = await similarProducts(category, lastId)
      console.log(response.data)
      setRelatedProducts((prev) => [...prev, ...response.data])

      if (response.data.length < 8) {
        setHasMore(false)
      }

    } catch (e) {
      // toast.error('failed to load products')
      setError('failed to load products')
    } finally {
      setLoading(false)
    }
  }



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
    const newCart = {
      name: activeProduct.name || '',
      price: sizeObj.price,
      image: activeProduct.images[0],
      size: sizeObj.size,
      color: selectColor.color,
      quantity: quantity,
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
    <section ref={topRef} className="scroll-mt-20 max-w-6xl mx-auto px-4 py-6 md:px-8 md:py-10 font-sans text-zinc-950 flex flex-col gap-6">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md border border-zinc-200 bg-white text-zinc-950 text-sm font-semibold hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700 transition-colors"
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
                {activeProduct.size.map((item, idx) => (
                  <button
                    key={idx}
                    className={`inline-flex items-center justify-center min-w-[44px] h-10 px-3.5 rounded-md border text-xs font-semibold transition-colors ${selectedSizeIndex === idx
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
                {currentcolors.map((item, idx) => (
                  <button
                    key={idx}
                    className={`inline-flex items-center justify-center min-w-[44px] h-10 px-3.5 rounded-md border text-xs font-semibold transition-colors ${selectedColorIndex === idx
                      ? 'border-purple-700 bg-purple-700 text-white'
                      : 'border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400 hover:bg-zinc-100'
                      }`}
                    onClick={() => setSelectedColorIndex(idx)}
                  >
                    {item.color}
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
                    className="inline-flex items-center justify-center w-10 h-10 text-zinc-600 hover:bg-zinc-100 transition-colors font-semibold text-base"
                    onClick={() => updateQuantity(-1)}
                  >
                    -
                  </button>
                  <div className="w-12 h-10 border-x border-zinc-200 bg-white flex items-center justify-center font-mono text-sm font-medium text-zinc-950 tabular-nums">
                    {quantity}
                  </div>
                  <button
                    className="inline-flex items-center justify-center w-10 h-10 text-zinc-950 hover:bg-zinc-100 hover:text-purple-700 transition-colors font-semibold text-base"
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
              onClick={cartHandler}
              className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-md bg-zinc-900 text-white text-sm font-semibold hover:bg-purple-700 active:bg-purple-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700 transition-colors"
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

      {error && toast.error(error)}
      {loading && <p>loading...</p>}
      {!hasMore && <p>no more products...</p>}
      <div ref={ref} className='h-20'></div>
      <Toaster />
    </section>
  )
}

export default Products


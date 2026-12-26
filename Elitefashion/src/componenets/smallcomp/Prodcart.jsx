import React, { useContext, useState } from 'react'
import { Check, ShoppingCart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ThemData } from '../../contex/Theme'

const Prodcart = ({ product }) => {
  const { setCartItems } = useContext(ThemData)
  const [added, setAdded] = useState(false)
  const navigate = useNavigate()

  const handleNavigate = () => {
    if (!product?._id) return
    navigate(`/product/${product._id}`, {
      state: { productDetails: product },
    })
  }

  const handleQuickAdd = (e) => {
    e.stopPropagation()

    const firstSize = product?.size?.[0]
    const firstColor = firstSize?.color?.[0]

    if (!firstSize || !firstColor?.sku) {
      handleNavigate()
      return
    }

    const newCart = {
      name: product?.name || '',
      price: firstSize.price,
      image: product?.images?.[0],
      size: firstSize.size,
      color: firstColor.color,
      quantity: 1,
      sku: firstColor.sku,
    }

    setCartItems((prev) => {
      const existIndex = prev.findIndex((item) => item.sku === newCart.sku)
      if (existIndex > -1) {
        const updated = [...prev]
        updated[existIndex] = {
          ...updated[existIndex],
          quantity: updated[existIndex].quantity + 1,
        }
        return updated
      }
      return [...prev, newCart]
    })

    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  const price = product?.size?.[0]?.price

  // Handle category whether it's an array ["Shirts", "Casual"] or a single string "Shirts"
  const categoriesList = Array.isArray(product?.category)
    ? product.category
    : product?.category
      ? [product.category]
      : []

  return (
    <article
      onClick={handleNavigate}
      className="group w-full flex flex-col rounded-xl border border-zinc-200 bg-white overflow-hidden hover:border-purple-700 hover:shadow-md transition-all cursor-pointer font-sans"
    >
      {/* Image Container */}
      <div className="relative bg-zinc-100 p-3 border-b border-zinc-200">
        <div className="w-full rounded-lg overflow-hidden border border-zinc-200 bg-white">
          <img
            src={product?.images?.[0]}
            alt={product?.name || 'Product'}
            className="w-full aspect-[3/4] object-cover block transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        {/* Category Badges with spacing */}
        {categoriesList.length > 0 && (
          <div className="absolute top-5 left-5 right-16 flex flex-wrap gap-1.5">
            {categoriesList.map((cat, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-white/95 border border-zinc-200 text-zinc-800"
              >
                {cat}
              </span>
            ))}
          </div>
        )}

        {/* Quick Add to Cart Button */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label="Quick add to cart"
          className={`absolute top-5 right-5 w-9 h-9 rounded-full flex items-center justify-center shadow-sm border transition-all cursor-pointer ${added
            ? 'bg-purple-700 border-purple-700 text-white'
            : 'bg-white/95 border-zinc-200 text-zinc-900 hover:bg-purple-700 hover:border-purple-700 hover:text-white'
            }`}
        >
          {added ? <Check size={16} /> : <ShoppingCart size={16} />}
        </button>
      </div>

      {/* Details & Action */}
      <div className="flex flex-col flex-1 justify-between p-4 gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-serif tracking-tight text-zinc-950 line-clamp-1 group-hover:text-purple-700 transition-colors">
            {product?.name}
          </h3>
          {price !== undefined && (
            <span className="text-sm font-semibold font-mono text-purple-700 tabular-nums">
              ${Number(price).toFixed(2)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            handleNavigate()
          }}
          className="w-full py-2.5 rounded-lg bg-zinc-900 text-white text-xs font-semibold tracking-wide group-hover:bg-purple-700 transition-colors cursor-pointer"
        >
          View Product
        </button>
      </div>
    </article>
  )
}

export default Prodcart
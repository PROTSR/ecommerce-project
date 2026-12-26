import React, { useState } from 'react'
import { Loader2, Pencil, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { DeleteProduct } from '../../../../contex/Api'

const LOW_STOCK_THRESHOLD = 5

const getTotalStock = (product) => {
  if (!Array.isArray(product?.size)) return 0
  return product.size.reduce((sizeSum, s) => {
    const colorSum = Array.isArray(s?.color)
      ? s.color.reduce((cSum, c) => cSum + (Number(c?.stock) || 0), 0)
      : 0
    return sizeSum + colorSum
  }, 0)
}

const getStockBadge = (stock) => {
  if (stock <= 0) {
    return {
      label: 'Out of Stock',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
    }
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return {
      label: 'Low Stock',
      className: 'bg-amber-50 text-amber-700 border-amber-200',
    }
  }
  return {
    label: 'In Stock',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  }
}

const ProductTable = ({
  products = [],
  isLoading = false,
  isFetchingMore = false,
  error = null,
  hasMore = false,
  loadMoreRef,
  onDeleted,
  onRetry,
}) => {
  const navigate = useNavigate()
  const [deletingId, setDeletingId] = useState(null)

  const delProduct = async (product) => {
    const confirmed = window.confirm(`Delete "${product.name}"? This cannot be undone.`)
    if (!confirmed) return

    setDeletingId(product._id)
    try {
      const res = await DeleteProduct(product._id)
      if (res.status === 200 || res.status === 204) {
        alert('Product deleted successfully')
        onDeleted?.(product._id)
      }
    } catch (e) {
      const status = e.response?.status
      if (status === 404) {
        alert('Product not found')
      } else if (status === 403) {
        alert('Access denied')
      } else {
        alert('Failed to delete product')
      }
      console.error(e)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              <th className="py-4 px-6 font-semibold">Product</th>
              <th className="py-4 px-6 font-semibold">Category</th>
              <th className="py-4 px-6 font-semibold">Price</th>
              <th className="py-4 px-6 font-semibold">Stock</th>
              <th className="py-4 px-6 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-16 text-center text-gray-500">
                  <div className="inline-flex items-center gap-2">
                    <Loader2 size={18} className="animate-spin" />
                    <span>Loading products...</span>
                  </div>
                </td>
              </tr>
            ) : error && products.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-16 text-center">
                  <p className="text-sm text-rose-600 mb-3">{error}</p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-gray-800 cursor-pointer"
                  >
                    Retry
                  </button>
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-16 text-center text-gray-400">
                  No products found matching your filters.
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const totalStock = getTotalStock(product)
                const badge = getStockBadge(totalStock)
                const isDeleting = deletingId === product._id

                return (
                  <tr key={product._id} className="hover:bg-gray-50/50 transition-colors">
                    {/* Product Column */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images?.[0]}
                          alt={product.name}
                          className="w-10 h-10 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-gray-800 text-sm truncate">
                            {product.name}
                          </span>
                          <span className="text-xs text-gray-400 font-medium">
                            SKU: {product.size?.[0]?.color?.[0]?.sku || '—'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6 text-gray-600 font-medium">
                      {Array.isArray(product.category)
                        ? product.category.join(', ')
                        : product.category || '—'}
                    </td>

                    {/* Price */}
                    <td className="py-4 px-6 font-semibold text-gray-800">
                      {product.size?.[0]?.price ?? '—'}
                    </td>

                    {/* Stock */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-700">{totalStock}</span>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isDeleting}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50"
                          title="Edit Product"
                          onClick={() =>
                            navigate(`/admin/productcrud/UpdateProduct/${product._id}`, {
                              state: { productupdate: product },
                            })
                          }
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                          title="Delete Product"
                          onClick={() => delProduct(product)}
                        >
                          {isDeleting ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Fixed-height Infinite Scroll Sentinel */}
      {!isLoading && products.length > 0 && (
        <div
          ref={loadMoreRef}
          style={{ overflowAnchor: 'none' }}
          className="h-16 border-t border-gray-100 flex items-center justify-center gap-2 text-xs text-gray-400"
        >
          {isFetchingMore && (
            <div className="inline-flex items-center gap-2 text-gray-500">
              <Loader2 size={16} className="animate-spin" />
              <span>Loading more products...</span>
            </div>
          )}

          {error && (
            <div className="inline-flex items-center gap-3">
              <span className="text-rose-600">{error}</span>
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1 rounded-lg bg-black text-white font-semibold hover:bg-gray-800 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {!hasMore && !isFetchingMore && !error && (
            <span>All products loaded.</span>
          )}
        </div>
      )}
    </div>
  )
}

export default ProductTable
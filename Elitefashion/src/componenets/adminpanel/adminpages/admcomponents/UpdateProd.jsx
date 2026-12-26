import React, { useContext, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { UpdateProduct } from '../../../../contex/Api'
import { ThemData } from '../../../../contex/Theme'

const getCategoryName = (cat) => (typeof cat === 'string' ? cat : cat?.name || '')

const UpdateProd = () => {
  const { categories = [], setCategories, COLORS = [], SIZES = [] } = useContext(ThemData)
  const location = useLocation()
  const { id } = useParams()
  const navigate = useNavigate()

  const passedProduct = location.state?.productupdate

  const [formData, setFormData] = useState(() => ({
    ...passedProduct,
    name: passedProduct?.name || '',
    images:
      Array.isArray(passedProduct?.images) && passedProduct.images.length > 0
        ? passedProduct.images
        : [''],
    category: Array.isArray(passedProduct?.category) ? passedProduct.category : [],
    description: passedProduct?.description || '',
    size:
      Array.isArray(passedProduct?.size) && passedProduct.size.length > 0
        ? passedProduct.size.map((s) => ({
          ...s,
          size: s?.size || SIZES[0] || 'S',
          price: s?.price ?? 0,
          color:
            Array.isArray(s?.color) && s.color.length > 0
              ? s.color.map((c) => ({
                ...c,
                sku: c?.sku || '',
                color: Array.isArray(c?.color) && c.color.length > 0 ? c.color : [COLORS[0] || 'Black'],
                stock: c?.stock ?? 0,
              }))
              : [{ sku: '', color: [COLORS[0] || 'Black'], stock: 0 }],
        }))
        : [
          {
            size: SIZES[0] || 'S',
            price: 0,
            color: [{ sku: '', color: [COLORS[0] || 'Black'], stock: 0 }],
          },
        ],
  }))

  const [inputCategory, setInputCategory] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Safely merge any product categories missing from global categories (no infinite loop)
  useEffect(() => {
    if (!Array.isArray(formData.category) || formData.category.length === 0) return
    setCategories((prev) => {
      const existingLower = new Set(prev.map((c) => getCategoryName(c).toLowerCase()))
      const missing = formData.category.filter(
        (cat) => cat && !existingLower.has(cat.toLowerCase())
      )
      return missing.length > 0 ? [...prev, ...missing] : prev
    })
  }, [formData.category, setCategories])

  // Prevent overwriting a real product with blank defaults after a hard page refresh
  if (!passedProduct) {
    return (
      <div className="text-black p-8 bg-gray-100 col-span-10 flex flex-col items-start gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Update Product</h1>
        <p className="text-sm text-gray-600">
          Product details are missing (this happens if the page was refreshed directly).
          Go back to Products Management and click Edit again.
        </p>
        <button
          type="button"
          onClick={() => navigate('/admin/productcrud')}
          className="px-5 py-2.5 bg-black text-white text-sm font-semibold rounded-lg hover:bg-gray-800 transition cursor-pointer"
        >
          Back to Products
        </button>
      </div>
    )
  }

  // Text input
  const nameInputHandler = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  // Images
  const addImages = () => {
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, ''],
    }))
  }

  const removeImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }))
  }

  const updateImage = (e, index) => {
    const { value } = e.target
    setFormData((prev) => {
      const updatedImages = [...prev.images]
      updatedImages[index] = value
      return { ...prev, images: updatedImages }
    })
  }

  // Categories
  const handleCategory = (cat) => {
    setFormData((prev) => {
      const exists = prev.category.some((c) => c.toLowerCase() === cat.toLowerCase())
      const updatedCategory = exists
        ? prev.category.filter((c) => c.toLowerCase() !== cat.toLowerCase())
        : [...prev.category, cat]
      return { ...prev, category: updatedCategory }
    })
  }

  const customCategory = () => {
    const trimmed = inputCategory.trim().toUpperCase()
    if (!trimmed) return

    setCategories((prev) => {
      const exists = prev.some((c) => getCategoryName(c).toLowerCase() === trimmed.toLowerCase())
      return exists ? prev : [...prev, trimmed]
    })

    setFormData((prev) => {
      const exists = prev.category.some((c) => c.toLowerCase() === trimmed.toLowerCase())
      return exists ? prev : { ...prev, category: [...prev.category, trimmed] }
    })

    setInputCategory('')
  }

  // Description
  const handleDescription = (e) => {
    const { value } = e.target
    setFormData((prev) => ({
      ...prev,
      description: value,
    }))
  }

  // Size variants
  const addSize = () => {
    const newSize = {
      size: SIZES[0] || 'S',
      price: 0,
      color: [{ color: [COLORS[0] || 'Black'], sku: '', stock: 0 }],
    }
    setFormData((prev) => ({
      ...prev,
      size: [...prev.size, newSize],
    }))
  }

  const removeSize = (index) => {
    setFormData((prev) => ({
      ...prev,
      size: prev.size.filter((_, idx) => idx !== index),
    }))
  }

  const updateSizePrice = (e, index) => {
    const { name, value } = e.target
    const parsedValue = name === 'price' ? (value === '' ? '' : Number(value)) : value

    setFormData((prev) => {
      const updatedSize = [...prev.size]
      updatedSize[index] = { ...updatedSize[index], [name]: parsedValue }
      return { ...prev, size: updatedSize }
    })
  }

  // Color variants
  const updatedColorPropt = (e, sizeId, colorId) => {
    const { name, value } = e.target
    setFormData((prev) => {
      const updatedSizeProp = [...prev.size]
      const colorPropt = [...updatedSizeProp[sizeId].color]

      if (name === 'color') {
        colorPropt[colorId] = { ...colorPropt[colorId], color: [value] }
      } else if (name === 'stock') {
        colorPropt[colorId] = {
          ...colorPropt[colorId],
          stock: value === '' ? '' : Number(value),
        }
      } else {
        colorPropt[colorId] = { ...colorPropt[colorId], [name]: value }
      }

      updatedSizeProp[sizeId] = { ...updatedSizeProp[sizeId], color: colorPropt }
      return { ...prev, size: updatedSizeProp }
    })
  }

  const addColor = (sizeId) => {
    const newColor = {
      color: [COLORS[0] || 'Black'],
      sku: '',
      stock: 0,
    }

    setFormData((prev) => {
      const updatedSizeProp = [...prev.size]
      const colorPropt = [...updatedSizeProp[sizeId].color, newColor]
      updatedSizeProp[sizeId] = { ...updatedSizeProp[sizeId], color: colorPropt }
      return { ...prev, size: updatedSizeProp }
    })
  }

  const removeColor = (cid, sid) => {
    setFormData((prev) => {
      const s = [...prev.size]
      const c = s[sid].color.filter((_, i) => i !== cid)
      s[sid] = { ...s[sid], color: c }
      return { ...prev, size: s }
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()

    const cleanedImages = formData.images.map((url) => url.trim()).filter(Boolean)
    if (cleanedImages.length === 0) {
      alert('Please provide at least one valid product image URL.')
      return
    }
    if (formData.category.length === 0) {
      alert('Please select at least one category.')
      return
    }
    if (formData.description.trim().length < 50) {
      alert('Description must be at least 50 characters.')
      return
    }

    const payload = {
      ...formData,
      name: formData.name.trim(),
      images: cleanedImages,
      description: formData.description.trim(),
      size: formData.size.map((s) => ({
        ...s,
        price: Number(s.price) || 0,
        color: s.color.map((c) => ({
          ...c,
          sku: c.sku.trim().toUpperCase(),
          stock: Number(c.stock) || 0,
        })),
      })),
    }

    setIsSaving(true)
    try {
      const response = await UpdateProduct(payload, id)
      if (response.status === 200 || response.status === 204) {
        alert('Product updated successfully')
        navigate('/admin/productcrud')
      }
    } catch (err) {
      const status = err.response?.status
      if (status === 404) {
        alert('Product not found')
      } else if (status === 403) {
        alert('Access denied')
      } else {
        alert(err.response?.data?.message || 'Invalid data, please enter data properly')
      }
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const categoryOptions = categories.map(getCategoryName).filter(Boolean)

  return (
    <div className="text-black p-5 bg-gray-100 col-span-10">
      <h1 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-2">Update Product</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Product Name */}
        <div>
          <label htmlFor="name" className="block mb-1 font-medium">
            Product Name*
          </label>
          <input
            className="w-full h-9 pl-3 rounded-lg outline-none border focus:ring-2 focus:ring-blue-500 bg-white"
            type="text"
            id="name"
            name="name"
            maxLength={100}
            onChange={nameInputHandler}
            required
            value={formData.name}
          />
        </div>

        {/* Images */}
        <div>
          <div className="flex justify-between w-full mb-1">
            <label className="block font-medium">Product Image URLs*</label>
            <button
              type="button"
              onClick={addImages}
              className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              + Add Image
            </button>
          </div>
          <div className="w-full flex flex-col gap-2">
            {formData.images.map((url, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                {url ? (
                  <img
                    className="h-10 w-10 border rounded-lg object-cover shrink-0 bg-white"
                    src={url}
                    alt={`Preview ${idx + 1}`}
                  />
                ) : (
                  <span className="h-10 w-10 border rounded-lg text-[10px] text-gray-400 flex items-center justify-center text-center shrink-0 bg-white">
                    No img
                  </span>
                )}

                <input
                  className="h-10 w-full pl-3 rounded-lg outline-none border focus:ring-2 focus:ring-blue-500 bg-white"
                  type="url"
                  name="images"
                  required
                  onChange={(e) => updateImage(e, idx)}
                  value={url}
                />
                {formData.images.length > 1 && (
                  <button
                    className="h-10 px-2 text-red-500 hover:text-red-700 cursor-pointer"
                    onClick={() => removeImage(idx)}
                    type="button"
                    aria-label="Remove image"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="flex flex-col gap-3">
          <label className="font-medium">Categories * (Select at least one or add new)</label>
          <div className="flex gap-3 flex-wrap">
            {categoryOptions.map((cat) => {
              const checked = formData.category.some(
                (c) => c.toLowerCase() === cat.toLowerCase()
              )
              return (
                <label
                  key={cat}
                  htmlFor={`cat-${cat}`}
                  className={`space-x-2 border px-2.5 py-1 rounded-lg cursor-pointer transition bg-white ${checked ? 'bg-blue-100 border-blue-400 text-blue-800' : ''
                    }`}
                >
                  <input
                    type="checkbox"
                    className="rounded text-blue-600 focus:ring-blue-500 mr-1"
                    checked={checked}
                    onChange={() => handleCategory(cat)}
                    name={cat}
                    id={`cat-${cat}`}
                  />
                  <span>{cat}</span>
                </label>
              )
            })}
          </div>
          <div className="flex items-center gap-2">
            <input
              className="outline-none border rounded-lg h-9 w-80 pl-3 focus:ring-2 focus:ring-blue-500 bg-white"
              type="text"
              placeholder="Add category..."
              value={inputCategory}
              onChange={(e) => setInputCategory(e.target.value)}
            />
            <button
              type="button"
              onClick={customCategory}
              className="bg-blue-500 text-white px-3 h-9 rounded-md hover:bg-blue-600 cursor-pointer"
            >
              + Add
            </button>
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block mb-1 font-medium">
            Description *
          </label>
          <textarea
            className="w-full outline-none border-2 rounded-xl p-2.5 bg-white focus:ring-2 focus:ring-blue-500 h-24"
            name="description"
            id="description"
            required
            minLength={50}
            value={formData.description}
            placeholder="Product description..."
            onChange={handleDescription}
          />
          <span className="text-xs text-gray-500">
            {formData.description.trim().length}/50 characters minimum
          </span>
        </div>

        {/* Size & Color Variants */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold text-gray-800">Size & Color Variants</h3>
            <button
              type="button"
              className="bg-blue-500 text-white px-3 h-9 rounded-md hover:bg-blue-600 cursor-pointer"
              onClick={addSize}
            >
              + Add Size Variant
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {formData.size.map((sizeVariant, sid) => (
              <div key={sid} className="w-full bg-gray-200 p-4 rounded-xl flex flex-col gap-4">
                <div className="flex gap-6 items-end">
                  <div className="w-1/2">
                    <label htmlFor={`size-${sid}`} className="block mb-0.5 text-xs font-medium">
                      Size
                    </label>
                    <select
                      value={sizeVariant.size}
                      onChange={(e) => updateSizePrice(e, sid)}
                      name="size"
                      id={`size-${sid}`}
                      className="w-full h-11 outline-none border-2 rounded-lg pl-2 bg-white"
                    >
                      {SIZES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="w-1/2">
                    <label htmlFor={`price-${sid}`} className="block mb-0.5 text-xs font-medium">
                      Price (₹)
                    </label>
                    <input
                      type="number"
                      name="price"
                      id={`price-${sid}`}
                      min={0}
                      required
                      value={sizeVariant.price}
                      onChange={(e) => updateSizePrice(e, sid)}
                      className="w-full h-11 outline-none border-2 rounded-lg pl-2 bg-white"
                    />
                  </div>

                  {formData.size.length > 1 && (
                    <button
                      type="button"
                      className="text-red-500 font-semibold h-11 px-2 cursor-pointer"
                      onClick={() => removeSize(sid)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                {/* Colors */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Colors for Size {sizeVariant.size}</span>
                    <button
                      type="button"
                      onClick={() => addColor(sid)}
                      className="text-blue-800 text-sm font-bold cursor-pointer"
                    >
                      + Add Color
                    </button>
                  </div>

                  {sizeVariant.color.map((c, cid) => (
                    <div
                      key={cid}
                      className="w-full flex items-center justify-between gap-3 p-2.5 bg-white rounded-lg border"
                    >
                      <input
                        type="text"
                        name="sku"
                        id={`sku-${sid}-${cid}`}
                        required
                        value={c.sku}
                        onChange={(e) => updatedColorPropt(e, sid, cid)}
                        placeholder="SKU (e.g. SHT-BLK-S)"
                        className="w-1/3 h-9 outline-none border rounded-md pl-2"
                      />
                      <select
                        value={c.color?.[0] || COLORS[0] || ''}
                        onChange={(e) => updatedColorPropt(e, sid, cid)}
                        name="color"
                        id={`color-${sid}-${cid}`}
                        className="w-1/3 h-9 outline-none border rounded-md pl-2"
                      >
                        {COLORS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                      <input
                        value={c.stock}
                        min={0}
                        required
                        className="w-1/3 h-9 outline-none border rounded-md pl-2"
                        type="number"
                        name="stock"
                        id={`stock-${sid}-${cid}`}
                        onChange={(e) => updatedColorPropt(e, sid, cid)}
                      />
                      {sizeVariant.color.length > 1 && (
                        <button
                          type="button"
                          className="text-red-500 font-semibold text-xs px-2 cursor-pointer"
                          onClick={() => removeColor(cid, sid)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit & Cancel */}
        <div className="w-full flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => navigate('/admin/productcrud')}
            className="w-60 bg-black text-white font-semibold py-3 rounded-lg hover:bg-gray-800 transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="w-60 bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition cursor-pointer disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default UpdateProd
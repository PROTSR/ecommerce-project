import React, { useContext, useEffect, useState } from 'react'
import {
  User,
  Package,
  CheckCircle,
  Edit3,
  X,
  Save,
  Clock,
  LogOut,
} from 'lucide-react'
import { ThemData } from '../../contex/Theme'
import { getOrders, UpdateProfile, UserLogout } from '../../contex/Api'
import { useNavigate } from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'

export default function Profile() {
  const navigate = useNavigate()
  const { setUserDetail, userDetail } = useContext(ThemData)

  const [activeTab, setActiveTab] = useState('personal')
  const [user, setUser] = useState(userDetail || {})
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState(userDetail || {})
  const [showSuccess, setShowSuccess] = useState(false)

  // Orders & Pagination States
  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('RECENT-ORDERS')
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [expandedOrderId, setExpandedOrderId] = useState(null)

  useEffect(() => {
    if (userDetail) {
      setUser(userDetail)
      setFormData(userDetail)
    }
  }, [userDetail])

  // Fetch Orders when Orders tab is active or page/sort changes
  useEffect(() => {
    if (activeTab !== 'orders') return

    let isCancelled = false

    async function getOrdersData() {
      setLoading(true)
      try {
        const response = await getOrders(page, sort)
        const fetchedOrders = response.data

        if (isCancelled) return

        setOrders((prev) =>
          page === 1 ? fetchedOrders : [...prev, ...fetchedOrders]
        )

        if (fetchedOrders.length < 10) {
          setHasMore(false)
        }
      } catch (error) {
        console.error(error)
        if (!isCancelled) {
          toast.error('Failed to fetch orders')
        }
      } finally {
        if (!isCancelled) {
          setLoading(false)
        }
      }
    }

    getOrdersData()

    return () => {
      isCancelled = true
    }
  }, [activeTab, page, sort])

  const handleSortChange = (newSort) => {
    setSort(newSort)
    setPage(1)
    setHasMore(true)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      const response = await UpdateProfile(formData)
      if (response.status !== 200) {
        return toast.error(response.data?.message || 'Failed to update profile')
      }
      const updatedUser = response.data?.user || response.data?.data || formData
      setUser(updatedUser)
      setUserDetail(updatedUser)
      setIsEditing(false)
      setShowSuccess(true)
      toast.success('Profile updated!')
      setTimeout(() => setShowSuccess(false), 3000)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile')
    }
  }

  const handleCancel = () => {
    setFormData(user)
    setIsEditing(false)
  }

  const handleLogout = async () => {
    try {
      await UserLogout()
      setUserDetail(null)
      navigate('/login')
    } catch (error) {
      toast.error('Failed to log out')
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:p-10 font-sans text-zinc-950">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
            Account
          </span>
          <h1 className="text-3xl font-serif tracking-tight text-zinc-950 mt-0.5">
            My Account
          </h1>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-red-200 bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>

      {/* Top Tab Navigation */}
      <div className="border-b border-zinc-200 mb-8">
        <nav className="flex gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`pb-4 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${activeTab === 'personal'
              ? 'border-purple-700 text-purple-700'
              : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
          >
            <User className="w-4 h-4" /> Personal Details
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`pb-4 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${activeTab === 'orders'
              ? 'border-purple-700 text-purple-700'
              : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
          >
            <Package className="w-4 h-4" /> Orders
          </button>
        </nav>
      </div>

      {/* Success Notification */}
      {showSuccess && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-center gap-2 text-sm">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span>Profile details updated successfully!</span>
        </div>
      )}

      {/* Tab Content: Personal Details */}
      {activeTab === 'personal' && (
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-zinc-200 shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6 pb-4 border-b border-zinc-100">
            <div>
              <h2 className="text-xl font-serif text-zinc-950">Personal Information</h2>
              <p className="text-sm text-zinc-500">
                Manage your personal details and shipping address.
              </p>
            </div>
            {!isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-950 text-white text-xs font-semibold rounded-full hover:bg-purple-700 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Details
              </button>
            )}
          </div>

          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                  Full Name
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="name"
                    value={formData?.name || ''}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700"
                  />
                ) : (
                  <p className="text-base font-medium text-zinc-900">
                    {user?.name || 'N/A'}
                  </p>
                )}
              </div>

              {/* Gender */}
              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                  Gender
                </label>
                {isEditing ? (
                  <select
                    name="gender"
                    value={formData?.gender || 'MALE'}
                    onChange={handleInputChange}
                    className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700 bg-white"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                ) : (
                  <p className="text-base font-medium text-zinc-900 capitalize">
                    {user?.gender ? user.gender.toLowerCase() : 'N/A'}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                  Email Address
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    value={formData?.email || ''}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700"
                  />
                ) : (
                  <p className="text-base font-medium text-zinc-900">
                    {user?.email || 'N/A'}
                  </p>
                )}
              </div>

              {/* Street */}
              <div className="md:col-span-2 pt-4 border-t border-zinc-100">
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                  Street
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="street"
                    placeholder="Street"
                    value={formData?.street || ''}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700"
                  />
                ) : (
                  <p className="text-base font-medium text-zinc-900">
                    {user?.street || 'No address saved'}
                  </p>
                )}
              </div>

              {/* State, City, Pincode */}
              <div className="md:col-span-2 pt-4 border-t border-zinc-100 grid md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                    State
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="state"
                      placeholder="State"
                      value={formData?.state || ''}
                      onChange={handleInputChange}
                      required
                      className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700"
                    />
                  ) : (
                    <p className="text-base font-medium text-zinc-900">
                      {user?.state || 'No address saved'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                    City
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="city"
                      placeholder="City"
                      value={formData?.city || ''}
                      onChange={handleInputChange}
                      required
                      className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700"
                    />
                  ) : (
                    <p className="text-base font-medium text-zinc-900">
                      {user?.city || 'No address saved'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                    Pincode
                  </label>
                  {isEditing ? (
                    <input
                      type="number"
                      name="pincode"
                      placeholder="Pincode"
                      value={formData?.pincode || ''}
                      onChange={handleInputChange}
                      required
                      className="w-full p-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-purple-700"
                    />
                  ) : (
                    <p className="text-base font-medium text-zinc-900">
                      {user?.pincode || 'No address saved'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-950 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-zinc-950 text-white text-xs font-semibold rounded-full hover:bg-purple-700 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Update Details
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tab Content: Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-xl font-serif text-zinc-950">Order History</h2>
              <p className="text-sm text-zinc-500">
                View and track your previous purchases.
              </p>
            </div>

            <select
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-800 focus:outline-none focus:border-purple-700 cursor-pointer"
            >
              <option value="RECENT-ORDERS">Most Recent</option>
              <option value="OLDEST-ORDERS">Oldest First</option>
            </select>
          </div>

          {!loading && orders.length === 0 && (
            <div className="py-14 text-center rounded-2xl border border-dashed border-zinc-300 bg-white">
              <p className="text-sm text-zinc-500">You have no orders yet.</p>
            </div>
          )}

          {orders.map((order) => {
            const isExpanded = expandedOrderId === order._id
            const placedDate = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString()
              : null

            return (
              <div
                key={order._id}
                className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200 shadow-sm hover:border-purple-300 transition-all"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-zinc-950 text-sm">
                        #{String(order._id).slice(-8).toUpperCase()}
                      </span>

                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${order.isDelevered
                          ? 'bg-green-100 text-green-800'
                          : 'bg-purple-100 text-purple-800'
                          }`}
                      >
                        {order.isDelevered ? 'Delivered' : 'In Progress'}
                      </span>

                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${order.isPaid
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                      >
                        {order.isPaid
                          ? `Paid (${order.paymentType})`
                          : `Unpaid (${order.paymentType})`}
                      </span>
                    </div>

                    {placedDate && (
                      <p className="text-xs text-zinc-500 mt-1.5 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> Placed on {placedDate}
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-zinc-500 uppercase tracking-wider block">
                      Total
                    </span>
                    <span className="text-lg font-mono font-bold text-purple-700">
                      ₹{Number(order.totalPrice || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Order Items */}
                <div className="mt-4 space-y-3">
                  {(order.orderItems || []).map((item, idx) => (
                    <div
                      key={item._id || item.sku || idx}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-14 object-cover rounded-lg border border-zinc-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-zinc-500">
                            Qty: {item.quantity} · SKU: {item.sku}
                          </p>
                        </div>
                      </div>

                      <span className="font-mono font-medium text-zinc-900 shrink-0">
                        ₹{Number(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Expandable Details */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-zinc-600 bg-zinc-50 p-4 rounded-xl">
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Shipping Address
                      </p>
                      <p>{order.shippingAddress?.street}</p>
                      <p>
                        {order.shippingAddress?.city}, {order.shippingAddress?.state} -{' '}
                        {order.shippingAddress?.pincode}
                      </p>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <p>
                        Tax:{' '}
                        <span className="font-mono font-semibold text-zinc-900">
                          ₹{Number(order.taxPrice || 0).toFixed(2)}
                        </span>
                      </p>
                      <p>
                        Shipping:{' '}
                        <span className="font-mono font-semibold text-zinc-900">
                          ₹{Number(order.shippingCharge || 0).toFixed(2)}
                        </span>
                      </p>
                      <p>
                        Payment Status:{' '}
                        <span className="font-semibold text-zinc-900">
                          {order.paymentResult}
                        </span>
                      </p>
                      {order.isDelevered && order.deleveredAt && (
                        <p>
                          Delivered on:{' '}
                          <span className="font-semibold text-zinc-900">
                            {new Date(order.deleveredAt).toLocaleDateString()}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Toggle Details Button */}
                <div className="mt-4 pt-3 border-t border-zinc-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOrderId(isExpanded ? null : order._id)
                    }
                    className="text-xs font-semibold text-purple-700 hover:underline cursor-pointer"
                  >
                    {isExpanded ? 'Hide Details' : 'View Order Details'}
                  </button>
                </div>
              </div>
            )
          })}

          {loading && (
            <p className="text-center text-sm text-zinc-500 py-4">
              Loading orders...
            </p>
          )}

          {!loading && hasMore && orders.length > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setPage((prev) => prev + 1)}
                className="px-6 py-2.5 rounded-full border border-zinc-200 bg-white text-xs font-semibold text-zinc-900 hover:border-purple-700 hover:text-purple-700 transition-colors cursor-pointer"
              >
                Load More Orders
              </button>
            </div>
          )}
        </div>
      )}

      <Toaster />
    </div>
  )
}
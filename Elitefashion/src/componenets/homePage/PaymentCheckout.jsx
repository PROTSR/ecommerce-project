import React, { useContext, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ThemData } from '../../contex/Theme'
import { AddOrder } from '../../contex/Api'

export default function PaymentCheckout() {
  const { userDetail, cartItems = [], setCartItems } = useContext(ThemData)
  const navigate = useNavigate()
  const location = useLocation()

  const totalAmount = Number(location.state?.totalPay) || 0
  const shippingCharge = Number(location.state?.shippingCharge ?? 15) || 0
  const tax = Number(location.state?.tax) || 0

  // Include profile address only if userDetail has address fields
  const savedProfileAddresses = useMemo(() => {
    if (!userDetail?.street && !userDetail?.city && !userDetail?.pincode) return []
    return [
      {
        label: 'Home',
        name: userDetail?.name || '',
        street: userDetail?.street || '',
        city: userDetail?.city || '',
        state: userDetail?.state || '',
        pincode: userDetail?.pincode || '',
      },
    ]
  }, [userDetail])

  const [addresses, setAddresses] = useState([])
  const allAddresses = useMemo(
    () => [...savedProfileAddresses, ...addresses],
    [savedProfileAddresses, addresses]
  )

  const [selectedAddressId, setSelectedAddressId] = useState(0)
  const [isAddingNew, setIsAddingNew] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [isOrderPlaced, setIsOrderPlaced] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // Always initialize controlled inputs with strings (never undefined)
  const [paymentDetail, setPaymentDetail] = useState({
    cardNumber: '',
    cvc: '',
    cardDate: '',
  })

  // New Address Form State
  const [newAddress, setNewAddress] = useState({
    label: '',
    name: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  })

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setNewAddress((prev) => ({ ...prev, [name]: value }))
  }

  const handleSaveNewAddress = (e) => {
    e.preventDefault()
    if (!newAddress.street.trim() || !newAddress.city.trim() || !newAddress.state.trim() || !newAddress.pincode.trim()) {
      setErrorMsg('Please fill in all required address fields.')
      return
    }

    const createdAddress = {
      label: newAddress.label.trim() || 'Custom Address',
      name: newAddress.name.trim(),
      street: newAddress.street.trim(),
      city: newAddress.city.trim(),
      state: newAddress.state.trim(),
      pincode: newAddress.pincode.trim(),
    }

    const nextIndex = savedProfileAddresses.length + addresses.length
    setAddresses((prev) => [...prev, createdAddress])
    setSelectedAddressId(nextIndex) // selects the newly added address
    setIsAddingNew(false)
    setErrorMsg('')
    setNewAddress({ label: '', name: '', street: '', city: '', state: '', pincode: '' })
  }

  const handleInputPayments = (e) => {
    const { name, value } = e.target
    setPaymentDetail((prev) => ({ ...prev, [name]: value }))
  }

  const handlePlaceOrder = async () => {
    setErrorMsg('')

    if (!userDetail?._id) {
      setErrorMsg('Please log in before placing an order.')
      return
    }

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      setErrorMsg('Your cart is empty.')
      return
    }

    const selectedAddress = allAddresses[selectedAddressId]
    if (
      !selectedAddress?.street ||
      !selectedAddress?.city ||
      !selectedAddress?.state ||
      !selectedAddress?.pincode
    ) {
      setErrorMsg('Please select or add a complete shipping address.')
      return
    }

    if (paymentMethod === 'card') {
      const digitsOnlyCard = paymentDetail.cardNumber.replace(/\s+/g, '')
      const digitsOnlyCvc = paymentDetail.cvc.trim()
      const dateTrimmed = paymentDetail.cardDate.trim()
      const isValidCard = /^\d{15,16}$/.test(digitsOnlyCard)
      const isValidDate = /^(0[1-9]|1[0-2])\/?\d{2}$/.test(dateTrimmed)
      const isValidCvc = /^\d{3,4}$/.test(digitsOnlyCvc)

      if (!isValidCard) {
        setErrorMsg('Please enter a valid 15–16 digit card number.')
        return
      }
      if (!isValidDate) {
        setErrorMsg('Please enter a valid expiry date (MM/YY).')
        return
      }
      if (!isValidCvc) {
        setErrorMsg('Please enter a valid 3–4 digit CVC.')
        return
      }
    }

    const orderObj = {
      customerId: userDetail._id,
      orderItems: [...cartItems],
      shippingAddress: {
        street: selectedAddress.street.trim(),
        city: selectedAddress.city.trim(),
        state: selectedAddress.state.trim(),
        pincode: Number(selectedAddress.pincode),
      },
      paymentType: paymentMethod,
      // Do NOT send or store raw cardNumber / cvc / cardDate in your database
      paymentDetail: {},
      paymentResult: 'success',
      taxPrice: tax,
      shippingCharge,
      totalPrice: totalAmount,
      isPaid: true,
      paidAt: new Date().toISOString(),
      isDelevered: false,
    }

    setIsSubmitting(true)
    try {
      const response = await AddOrder(orderObj)
      if (response.status === 200 || response.status === 201) {
        setPaymentDetail({ cardNumber: '', cvc: '', cardDate: '' })
        setCartItems?.([])
        localStorage.removeItem('cart')
        setIsOrderPlaced(true)
      } else {
        setErrorMsg(response.data?.message || 'Could not place order. Please try again.')
      }
    } catch (error) {
      console.error(error)
      setErrorMsg(error.response?.data?.message || 'Failed to place order. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isOrderPlaced) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-xl shadow-sm border border-gray-100 text-center">
        <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Confirmed!</h2>
        <p className="text-gray-600 mb-6">
          Thank you for your purchase. We&apos;ve received your order details.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full bg-black text-white py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors cursor-pointer"
        >
          Back to Store
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 font-sans">
      {/* Navigation & Header */}
      <button
        type="button"
        onClick={() => navigate('/cart')}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-black mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </button>

      <h1 className="text-3xl font-bold text-gray-900 mb-6">Checkout</h1>

      {errorMsg && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Flow: Address & Payment */}
        <div className="lg:col-span-2 space-y-8">
          {/* Section 1: Address Selection */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-gray-700" /> Shipping Address
              </h2>
              {!isAddingNew && (
                <button
                  type="button"
                  onClick={() => setIsAddingNew(true)}
                  className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add New Address
                </button>
              )}
            </div>

            {/* List of Profile & Saved Addresses */}
            {!isAddingNew && (
              allAddresses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {allAddresses.map((addr, idx) => {
                    const isSelected = selectedAddressId === idx
                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedAddressId(idx)}
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${isSelected
                          ? 'border-black bg-gray-50/50'
                          : 'border-gray-200 hover:border-gray-300'
                          }`}
                      >
                        <span className="font-semibold text-sm text-gray-900">{addr.label}</span>
                        {addr.name && (
                          <p className="text-sm font-medium text-gray-800">{addr.name}</p>
                        )}
                        {addr.street && (
                          <p className="text-xs text-gray-500 mt-1">{addr.street}</p>
                        )}
                        {(addr.city || addr.state || addr.pincode) && (
                          <p className="text-xs text-gray-500">
                            {[addr.city, addr.state].filter(Boolean).join(', ')} {addr.pincode}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  No saved address found. Click &quot;Add New Address&quot; to enter shipping details.
                </p>
              )
            )}

            {/* Form: Add New Address */}
            {isAddingNew && (
              <form
                onSubmit={handleSaveNewAddress}
                className="space-y-4 bg-gray-50 p-4 rounded-lg border border-gray-200"
              >
                <h3 className="font-semibold text-sm text-gray-800">Add New Shipping Address</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    name="label"
                    placeholder="Address Label (e.g. Office)"
                    value={newAddress.label}
                    onChange={handleInputChange}
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full bg-white"
                  />
                  <input
                    type="text"
                    name="name"
                    placeholder="Full Name"
                    required
                    value={newAddress.name}
                    onChange={handleInputChange}
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full bg-white"
                  />
                </div>

                <input
                  type="text"
                  name="street"
                  placeholder="Street Address"
                  required
                  value={newAddress.street}
                  onChange={handleInputChange}
                  className="p-2.5 text-sm border border-gray-300 rounded-lg w-full bg-white"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    name="city"
                    placeholder="City"
                    required
                    value={newAddress.city}
                    onChange={handleInputChange}
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full bg-white"
                  />
                  <input
                    type="text"
                    name="state"
                    placeholder="State"
                    required
                    value={newAddress.state}
                    onChange={handleInputChange}
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full bg-white"
                  />
                  <input
                    type="number"
                    name="pincode"
                    placeholder="Pincode"
                    required
                    value={newAddress.pincode}
                    onChange={handleInputChange}
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full bg-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingNew(false)}
                    className="px-4 py-2 text-sm text-gray-600 hover:text-black cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm bg-black text-white rounded-lg font-medium hover:bg-gray-800 cursor-pointer"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Section 2: Payment Method */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-gray-700" /> Payment Method
            </h2>

            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="accent-black"
                />
                <span className="font-medium text-sm text-gray-800">Credit or Debit Card</span>
              </label>

              <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="payment"
                  value="wallet"
                  checked={paymentMethod === 'wallet'}
                  onChange={() => setPaymentMethod('wallet')}
                  className="accent-black"
                />
                <span className="font-medium text-sm text-gray-800">Wallet</span>
              </label>
            </div>

            {paymentMethod === 'card' && (
              <div className="mt-4 space-y-3 pt-2">
                <input
                  type="text"
                  name="cardNumber"
                  inputMode="numeric"
                  maxLength={19}
                  value={paymentDetail.cardNumber}
                  onChange={handleInputPayments}
                  placeholder="Card Number (15–16 digits)"
                  required
                  className="p-2.5 text-sm border border-gray-300 rounded-lg w-full"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    name="cardDate"
                    maxLength={5}
                    value={paymentDetail.cardDate}
                    onChange={handleInputPayments}
                    placeholder="MM/YY"
                    required
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full"
                  />
                  <input
                    type="text"
                    name="cvc"
                    inputMode="numeric"
                    maxLength={4}
                    value={paymentDetail.cvc}
                    onChange={handleInputPayments}
                    placeholder="CVC"
                    required
                    className="p-2.5 text-sm border border-gray-300 rounded-lg w-full"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm h-fit">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Summary</h2>

          <div className="border-b border-gray-100 pb-4 mb-4 text-sm text-gray-600 space-y-2">
            <div className="flex justify-between">
              <span>Items:</span>
              <span>{cartItems.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping:</span>
              <span>{shippingCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax:</span>
              <span>{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-100">
              <span className="font-semibold text-gray-900">Total Amount:</span>
              <span className="font-bold text-gray-900">{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handlePlaceOrder}
            className="w-full bg-black text-white py-3.5 px-4 rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSubmitting ? 'Placing Order...' : `Pay ${totalAmount.toFixed(2)}`}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400 mt-4">
            <ShieldCheck className="w-4 h-4" /> Secure Encrypted Checkout
          </div>
        </div>
      </div>
    </div>
  )
}
import React, { createContext, useEffect, useState, useMemo } from 'react'
import { getUser } from './Api'

export const ThemData = createContext()

const DEFAULT_CATEGORIES = ['JEANS', 'PENTS', 'FORMAL', 'TROUSER', 'SHIRT', 'TSHIRT', 'CASUAL']
const SIZES = ['S', 'M', 'L', 'XL', 'XXL']
const COLORS = ['Black', 'Blue', 'Maroon', 'Olive', 'Brown', 'Beige', 'Navy', 'Green', 'Grey', 'White']

const Theme = (props) => {
  const [categories, setCategories] = useState([...DEFAULT_CATEGORIES])
  const [cartProduct, setCartProduct] = useState(null)
  const [productData, setProductData] = useState([])
  const [userDetail, setUserDetail] = useState(null)
  const [productStats, setProductStats] = useState(null)
  const [adminDetail, setAdminDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem('cart')
      const parsed = savedCart ? JSON.parse(savedCart) : []
      return Array.isArray(parsed) ? parsed : []
    } catch (error) {
      console.log('failed to parse cart items', error)
      return []
    }
  })

  // Restore logged-in user from cookie on every app load / refresh
  useEffect(() => {
    let isMounted = true

    const restoreUser = async () => {
      try {
        const res = await getUser()
        const payload = res?.data
        if (isMounted && payload?.isAuthenticated && payload?.data) {
          setUserDetail(payload.data)
        } else if (isMounted) {
          setUserDetail(null)
        }
      } catch {
        if (isMounted) setUserDetail(null)
      } finally {
        if (isMounted) setAuthLoading(false)
      }
    }

    restoreUser()
    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems))
  }, [cartItems])

  const contextValue = useMemo(
    () => ({
      productData,
      setProductData,
      categories,
      setCategories,
      userDetail,
      setUserDetail,
      SIZES,
      COLORS,
      cartProduct,
      setCartProduct,
      cartItems,
      setCartItems,
      loading,
      setLoading,
      authLoading,
      adminDetail,
      setAdminDetail,
      productStats,
      setProductStats,
    }),
    [
      productData,
      categories,
      userDetail,
      cartProduct,
      cartItems,
      loading,
      authLoading,
      adminDetail,
      productStats,
    ]
  )

  return (
    <ThemData.Provider value={contextValue}>
      {props.children}
    </ThemData.Provider>
  )
}

export default Theme
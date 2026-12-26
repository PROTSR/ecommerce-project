// import React, { createContext, useEffect, useState, useMemo } from 'react'
// import { Api, getAdmin, getUser, ProductAnalytics, stockAnalytics } from './Api'
// import { useNavigate } from 'react-router-dom';

// export const ThemData = createContext()

// const DEFAULT_CATEGORIES = ['JEANS', 'PENTS', 'FORMAL', 'TROUSER', 'SHIRT', 'TSHIRT', 'CASUAL'];
// const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
// const COLORS = ['Black', 'Blue', 'Maroo', 'Olive', 'Brown', 'Beige', 'Navy', 'Green', 'Grey', 'White'];

// const Theme = (props) => {
//   const [categories, setCategories] = useState([...DEFAULT_CATEGORIES])
//   const [cartProduct, setCartProduct] = useState()
//   const [productData, setProductData] = useState([])
//   const [userDetail, setUserDetail] = useState(null)
//   const [pruductStats, setProductStats] = useState(null)
//   const [adminDetail, setAdminDetail] = useState(null)
//   const [loading, setLoading] = useState(true)
//   const [cartItems, setCartItems] = useState(() => {
//     try {
//       const savedCart = localStorage.getItem('cart')
//       const parsed = savedCart ? JSON.parse(savedCart) : []
//       return Array.isArray(parsed) ? parsed : []
//     } catch (error) {
//       console.log('failed to parse cart items', error)
//       return []
//     }
//   });

//   console.log(adminDetail)
//   console.log(pruductStats)

//   useEffect(()=>{
//    async function  getStats (){
//     try {
//       const response = await ProductAnalytics()
//       if(response.status === 200){
//         setProductStats(response.data?.data)
//       }
//     } catch (error) {
//       setProductStats(null)
//       console.log(error)
//     }
//    }
//    getStats()
//   },[])

//   useEffect(() => {
//     const getProducts = async () => {
//       try {
//         const response = await Api.get('/api/products/get')
//         console.log(response.data.data)
//         setProductData(response.data.data)
//       } catch (error) {
//         console.log(error)
//       }

//     }
//     getProducts()

//   }, [])

//   useEffect(() => {
//     localStorage.setItem('cart', JSON.stringify(cartItems))
//   }, [cartItems])





//   const contextValue = useMemo(() => ({
//     productData,
//     categories,
//     setCategories,
//     userDetail,
//     setUserDetail,
//     SIZES,
//     COLORS,
//     cartProduct,
//     setCartProduct,
//     cartItems,
//     setCartItems,
//     loading,
//     adminDetail,
//     setAdminDetail,
//     setLoading
//   }), [productData, userDetail, cartItems]);

//   return (
//     <ThemData.Provider value={contextValue} >
//       {props.children}
//     </ThemData.Provider>
//   )
// }

// export default Theme

import React, { createContext, useEffect, useState, useMemo } from 'react'
import { Api, ProductAnalytics } from './Api'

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
  const [loading, setLoading] = useState(true)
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

  // useEffect(() => {
  //   async function getStats() {
  //     try {
  //       const response = await ProductAnalytics()
  //       if (response.status === 200) {
  //         setProductStats(response.data?.data)
  //       }
  //     } catch (error) {
  //       setProductStats(null)
  //       console.log(error)
  //     }
  //   }
  //   getStats()
  // }, [])



  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems))
  }, [cartItems])

  const contextValue = useMemo(
    () => ({
      productData,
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
      adminDetail,
      setAdminDetail,
      productStats,
      setProductData
    }),
    [productData, categories, userDetail, cartProduct, cartItems, loading, adminDetail, productStats]
  )

  return (
    <ThemData.Provider value={contextValue}>
      {props.children}
    </ThemData.Provider>
  )
}

export default Theme
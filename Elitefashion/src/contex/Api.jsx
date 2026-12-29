import axios from 'axios'

export const Api = axios.create({
  baseURL: 'http://localhost:3000',
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
})



export const getUser = async () => {
  try {
    const res = await Api.get('/api/auth/profile')
    return res
  } catch (e) {
    console.error('error getting user details', e)
    throw e

  }

}

export const UserLogout = async () => {
  try {
    const res = await Api.post('api/auth/logout')
    return res
  } catch (error) {
    throw error
  }
}

export const SignupMethod = async (data) => {
  try {
    const res = await Api.post('/api/auth/register', data)
    return res
  } catch (e) {
    throw e;
  }
}

export const LoginMethod = async (data) => {
  try {
    const res = await Api.post('/api/auth/login', data)
    return res
  } catch (e) {
    console.error('LoginMethod Error:', e)
    throw e
  }
}

export const sendOtp = async (email) => {
  try {
    const res = await Api.post('/api/auth/forgotpassword', email)
    return res
  } catch (e) {
    console.error('Error getting otp:', e)
    throw e
  }
}
export const verifyOtp = async (data) => {
  try {
    const res = await Api.post('/api/auth/otp-verify', data)
    return res
  } catch (e) {
    console.error('otp not verified:', e)
    throw e
  }
}
export const resetPassword = async (data) => {
  try {
    const res = await Api.post('/api/auth/changepassword', data)
    return res
  } catch (e) {
    console.error('Errot changing password', e)
    throw e
  }
}

export const UpdateProfile = async (data) => {
  try {
    const res = await Api.put('/api/auth/updateprofile', data)
    return res
  } catch (error) {
    console.error("error updating detaila")
    throw error
  }
}



// Admin apis

export const AdminSignupMethod = async (data) => {
  try {
    const res = await Api.post('/api/admin_auth/register', data)
    return res
  } catch (e) {
    console.error('AdminSignupMethod Error:', e)
    throw e
  }
}

export const AdminLoginMethod = async (data) => {
  try {
    const res = await Api.post('/api/admin_auth/login', data)
    return res
  } catch (e) {
    console.error('AdminLoginMethod Error:', e)
    throw e
  }
}

export const AdminLogout = async () => {
  try {
    const res = await Api.post('api/admin_auth/admin-logout')
    return res
  } catch (error) {
    throw error
  }
}

export const AdminsendOtp = async (email) => {
  try {
    const res = await Api.post('/api/admin_auth/forgot-password', email)
    return res
  } catch (e) {
    console.error('Error getting otp:', e)
    throw e
  }
}

export const AdminverifyOtp = async (data) => {
  try {
    const res = await Api.post('/api/admin_auth/otpverify', data)
    return res
  } catch (e) {
    console.error('otp not verified:', e)
    throw e
  }
}

export const AdminresetPassword = async (data) => {
  try {
    const res = await Api.post('/api/admin_auth/change-password', data)
    return res
  } catch (e) {
    console.error('Errot changing password', e)
    throw e
  }
}

export const getAdmin = async () => {
  try {
    const res = await Api.get("/api/admin_auth/admin-profile")
    return res.data
  } catch (error) {
    throw error
  }
}

// 
// products api

export const UpdateProduct = async (data, id) => {
  try {
    const res = await Api.put(`/api/products/update/${id}`, data)
    return res

  } catch (error) {
    console.error('Error updating product details', error)
    throw error
  }
}

export const PostMethod = async (data) => {
  try {
    const res = await Api.post('/api/products/add', data)
    return res
  } catch (e) {
    console.error('PostMethod Error:', e)
    throw e
  }
}

export const DeleteProduct = async (id) => {
  try {
    const response = await Api.delete(`/api/products/delete/${id}`)
    return response

  } catch (error) {
    console.error('Error deleting product', error)
    throw error
  }
}

export const AddOrder = async (order) => {
  try {
    const res = await Api.post('/api/products/orders', order)
    return res
  } catch (error) {
    console.error('Error while placing Order:', error)
    throw error
  }

}

export const getOrders = async (page, sort) => {
  try {
    const res = await Api.get('/api/products/orders', { params: { page, sort } })
    return res
  } catch (error) {
    console.error('failed to fetch orders', error)
    throw error
  }
}

export const ProductAnalytics = async () => {
  try {
    const res = await Api.get("/api/products/analytics")
    return res
  } catch (error) {
    throw error
  }

}

export const stockAnalytics = async (search, sort, page, status) => {
  try {
    const res = await Api.query("/api/products/stock-analytics", { search, sort, page, status })
    return res
  } catch (error) {
    throw error
  }
}

export const reStock = async (payload, id) => {
  try {
    const res = await Api.patch(`/api/products/restock/${id}`, payload)
    return res
  } catch (error) {
    throw error
  }
}

export const similarProducts = async (category, lastId) => {
  try {
    const res = Api.get(`/api/products/similar-products`, { params: { category, lastId } })
    return res
  } catch (error) {
    throw error
  }
}
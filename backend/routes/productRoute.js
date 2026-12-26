const express = require('express')
const { orders, updateStock, stockAnalytics, deleteProduct, updateProduct, getOrders, AddProduct, getProductById, getAllProducts, addOrder, productAnalytics, similarProducts, adminProducts, updateOrder, adminCustomers } = require('../controllers/productController')
const AdminMiddleware = require('../middleware/AdminMiddleware')
const authMiddleware = require('../middleware/authmiddleware')
const route = express.Router()


route.query('/get', getAllProducts)
route.get('/get/:id', getProductById)
route.post('/orders', authMiddleware, addOrder)
route.get('/orders', authMiddleware, getOrders)
route.get('/similar-products', similarProducts)


route.query('/admin-items', AdminMiddleware, adminProducts)
route.post('/add', AdminMiddleware, AddProduct)
route.put('/update/:id', AdminMiddleware, updateProduct)
route.patch('/update/:id', AdminMiddleware, updateOrder)
route.delete('/delete/:id', AdminMiddleware, deleteProduct)
route.get('/analytics', AdminMiddleware, productAnalytics)
route.query('/stock-analytics', AdminMiddleware, stockAnalytics)
route.patch('/restock/:id', AdminMiddleware, updateStock)
route.query('/orders', AdminMiddleware, orders)
route.query('/customers', AdminMiddleware, adminCustomers)


module.exports = route
const express = require('express')
const {updateStock,stockAnalytics,deleteProduct,updateProduct,getOrders,AddProduct,getProductById,getAllProducts,addOrder,productAnalytics} = require('../controllers/productController')
const AdminMiddleware = require('../middleware/AdminMiddleware')
const authMiddleware = require('../middleware/authmiddleware')
const route = express.Router()


route.get('/get',getAllProducts)
route.get('/get/:id',getProductById)
route.post('/add',AdminMiddleware,AddProduct)
route.put('/update/:id',AdminMiddleware,updateProduct)
route.delete('/delete/:id',AdminMiddleware,deleteProduct)
route.get('/analytics',AdminMiddleware,productAnalytics)
route.get('/stock-analytics',AdminMiddleware,stockAnalytics)
route.post('/orders',authMiddleware,addOrder)
route.get('/orders',authMiddleware,getOrders)
route.patch('/restock/:id',AdminMiddleware,updateStock)


module.exports = route
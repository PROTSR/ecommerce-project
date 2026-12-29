const express = require('express')
const Product = require('../models/products')
const CartModel = require('../models/ProductCart')
const mongoose = require('mongoose')
const Order = require('../models/Order')
const User = require('../models/User')
const { options } = require('../routes/productRoute')

const getAllProducts = async (req, res) => {
    try {
        const { category, search, maxPrice, color, size, sortBy, limit = 10, page } = req.body
        const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        console.log(req.body)
        const preMatch = {}

        if (category !== 'ALL' && typeof category === 'string' && category.trim()) {
            const catRegex = {
                $regex: `^${escapeRegex(category.trim())}$`,
                $options: 'i'
            }
            preMatch.category = catRegex
        }

        if (typeof search === 'string' && search.trim()) {
            const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            preMatch.name = { $regex: escaped, $options: 'i' }
        }

        const variantMatch = {}

        if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice)) && maxPrice !== '' && maxPrice !== null) {
            variantMatch.price = { $lte: Number(maxPrice) }
        }

        if (typeof color === 'string' && color.trim() && color !== 'ALL') {
            const colorRegx = {
                $regex: `^${escapeRegex(color.trim())}$`,
                $options: 'i'
            }
            variantMatch.color = { $elemMatch: { color: colorRegx } }
        }

        if (typeof size === 'string' && size.trim() && size !== 'ALL') {
            const sizeRegx = size.trim()
            variantMatch.size = sizeRegx

        }

        if (Object.keys(variantMatch).length > 0) {
            preMatch.size = { $elemMatch: variantMatch }
        }

        let sortStage = { _id: -1 }
        const safePage = Math.max(1, Number(page) || 1)
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10))
        const skip = (safePage - 1) * safeLimit
        const pipeline = []

        if (Object.keys(preMatch).length) {
            pipeline.push({ $match: preMatch })
        }

        if (sortBy === 'price-asc') {
            pipeline.push({ $addFields: { _sortPrice: { $min: "$size.price" } } })
            sortStage = { _sortPrice: 1, _id: 1 }
        } else if (sortBy === 'price-desc') {
            pipeline.push({ $addFields: { _sortPrice: { $max: "$size.price" } } })
            sortStage = { _sortPrice: -1, _id: -1 }
        }

        pipeline.push({
            $facet: {
                data: [
                    { $sort: sortStage },
                    { $skip: skip },
                    { $limit: safeLimit },
                    { $project: { _sortPrice: 0 } }
                ],
                meta: [
                    { $count: 'total' }
                ]
            }
        })

        const [items] = await Product.aggregate(pipeline)

        const data = items?.data || []
        const total = items?.meta?.[0]?.total || 0
        const totalPages = Math.ceil(total / safeLimit)



        res.status(200).json({
            data,
            totalPages,
            page: safePage,
            limit: safeLimit,
            hasMore: safePage < totalPages,
            total
        })


    } catch (e) {
        console.log(e)
        res.status(500).json({
            message: "failed to load filtered products"
        })
    }
}
const getProductById = async (req, res) => {
    try {
        const productId = req.params.id
        const desiredProduct = await Product.findById(productId)
        if (desiredProduct) {
            res.status(201).json({
                success: true,
                messgae: "Product fetched successfully",
                data: desiredProduct
            })
        } else {
            res.status(404).json({
                success: false,
                message: 'product not found, try different id'
            })
        }
    } catch (e) {
        console.log(e)
        res.status(500).json({
            success: false,
            message: "something went wrong, try again"
        })
    }

}


const addToCart = async (req, res) => {
    try {
        const CartItemData = req.body
        const newItem = await CartModel.create(CartItemData)
        if (newItem) {
            return res.status(201).json({
                data: newItem
            })
        }

    } catch (error) {
        console.log(e)
        res.status(500).json({
            success: false,
            message: "something went wrong, try again"
        })
    }


}

const addOrder = async (req, res) => {
    try {
        const { userId } = req.userInfo
        const { orderItems, customerId, taxPrice, shippingCharge, totalPrice, paymentResult, paymentType, paymentDetail, shippingAddress, isDelevered, isPaid, paidAt } = req.body


        if (paymentType === 'card') {
            const date = paymentDetail.cardDate.length === 4
            const cvv = paymentDetail.cvc.length === 3
            const cardNumber = paymentDetail.cardNumber.length === 15

            if (!date || !cvv || !cardNumber) {
                return res.status(400).json({ message: 'Enter valid details' })
            }
        }

        if (!orderItems || orderItems.length === 0) {
            return res.status(400).json({ message: 'no order items provided' })
        }
        let subTotal = 0
        let formattedOrder = []

        for (const item of orderItems) {
            const product = await Product.findOne({ 'size.color.sku': item.sku })

            if (!product) {
                return res.status(404).json({ message: `Product not found` });
            }

            let sizeObj = null
            let colorVArientObj = null

            for (const size of product.size) {

                const foundProduct = size.color.find((i) => i.sku === item.sku)

                if (foundProduct) {
                    sizeObj = size
                    colorVArientObj = foundProduct
                    break
                }
            }

            if (colorVArientObj.stock < item.quantity) {
                return res.status(400).json({ message: `${product.name} is out of stock` });
            }

            colorVArientObj.stock -= item.quantity

            subTotal += (sizeObj.price * item.quantity)

            await product.save()

            formattedOrder.push({
                color: item.color,
                name: item.name,
                size: sizeObj.size,
                image: item.image,
                price: sizeObj.price,
                quantity: item.quantity,
                sku: item.sku
            })

        }
        const tax = (subTotal * 8) / 100

        const newOrder = await Order.create({
            customerId: userId,
            orderItems: formattedOrder,
            taxPrice: tax,
            shippingCharge: 15,
            totalPrice: subTotal + tax + 15,
            paymentType: paymentType,
            paymentDetail: paymentType === 'card' ? paymentDetail : { cardNumber: null, cardDate: null, cvc: null },
            paymentResult: paymentResult,
            shippingAddress: shippingAddress,
            isPaid: isPaid,
            paidAt: paidAt,
            isDelevered: isDelevered,
            deleveredAt: null
        })
        res.status(201).json({ message: 'Order added successfully', data: newOrder })


    } catch (error) {
        res.status(500).json({ message: `something wrong ${error}` })
    }
}

const getOrders = async (req, res) => {
    try {
        const userId = req.userInfo.userId
        const page = parseInt(req.query.page) || 1
        const limit = parseInt(req.query.limit) || 10
        const sort = req.query.sort === 'RECENT-ORDERS' ? -1 : 1
        const skip = (page - 1) * limit
        // const orderData = await Order.find({ customerId: userId }).sort({ createdAt: -1 }).limit(limit).skip(skip)
        const orderData = await Order.aggregate([
            {
                $match: {
                    customerId: new mongoose.Types.ObjectId(userId),

                }
            },
            {
                $sort: { createdAt: sort }
            },
            {
                $skip: skip
            },
            {
                $limit: limit
            },
            {
                $project: {
                    customerId: 0

                }
            }
        ])
        if (!orderData) {
            return res.status(404).json({ message: "data not found" })
        }

        res.status(200).json(orderData)
    } catch (error) {
        res.status(500).json({ message: `something wrong ${error}` })
    }
}

const similarProducts = async (req, res) => {
    try {
        const lastId = req.query.lastId
        const category = req.query.category
        const limit = 8

        const filter = lastId && category ? { _id: { $lt: lastId } } : {}

        const newProducts = await Product.find(filter).sort({ _id: -1 }).limit(limit)
        res.status(200).json(newProducts)
    } catch (error) {
        res.status(500).json({ message: `something wrong ${error}` })
    }
}

// Admin Apis

const adminProducts = async (req, res) => {
    try {
        const { search, page, category, stock } = req.body
        const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const LOW_STOCK_THRESHOLD = 5
        const limit = 10

        const preMatch = {}

        if (typeof category === 'string' && category.trim()) {
            const catReg = {
                $regex: `^${escapeRegex(category.trim())}$`,
                $options: 'i'
            }
            preMatch.category = catReg
        }

        if (typeof search === 'string' && search.trim()) {
            const searchReg = {
                $regex: escapeRegex(search.trim()),
                $options: 'i'
            }
            preMatch.$or = [
                { name: { $regex: escapeRegex(search.trim()), $options: 'i' } },
                { 'size.color.sku': { $regex: escapeRegex(search.trim()), $options: 'i' } }
            ]
        }

        if (typeof stock === 'string' && stock.trim()) {
            const s = stock.trim().toLowerCase()

            if (s === 'out-of-stock' || s === 'out of stocks') {
                preMatch._totalStock = { $lte: 0 }
            } else if (s === 'low-stock' || s === 'low stock') {
                preMatch._totalStock = { $gt: 0, $lte: LOW_STOCK_THRESHOLD }
            } else if (s === 'in-stock' || s === 'in stock') {
                preMatch._totalStock = { $gt: LOW_STOCK_THRESHOLD }
            }
        }

        const safePage = Math.max(1, Number(page) || 1)
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10))
        const skip = (safePage - 1) * safeLimit

        const pipeline = []

        pipeline.push({
            $addFields: {
                _totalStock: {
                    $sum: {
                        $map: {
                            input: { $ifNull: ['$size', []] },
                            as: 'sz',
                            in: {
                                $sum: { $ifNull: ['$$sz.color.stock', []] }
                            }
                        }
                    }
                }
            }
        })

        pipeline.push({ $match: preMatch })

        pipeline.push({
            $facet: {
                data: [
                    { $sort: { _id: -1 } },
                    { $skip: skip },
                    { $limit: safeLimit },
                    { $project: { _totalStock: 0 } },
                ],
                meta: [
                    { $count: 'total' }
                ]
            }
        })

        const [items] = await Product.aggregate(pipeline)

        const data = items?.data || []
        const total = items?.meta?.[0]?.total || 0
        const totalPages = Math.ceil(total / safeLimit)


        res.status(200).json({
            data,
            totalPages,
            page: safePage,
            limit: safeLimit,
            hasMore: safePage < totalPages,
            total
        })


    } catch (e) {
        console.log(e)
        res.status(500).json({
            message: "failed to load products"
        })
    }
}

const productAnalytics = async (req, res) => {
    try {
        const [orderStats, productStats] = await Promise.all([
            Order.aggregate([
                {
                    $addFields: {
                        subtotal: {
                            $subtract: [{ $subtract: ["$totalPrice", "$taxPrice"] }, "$shippingCharge"]
                        },
                        totalProducts: {
                            $sum: "$orderItems.quantity"
                        }
                    }
                },

                {
                    $group: {
                        _id: null,
                        totalSales: { $sum: "$subtotal" },
                        products: {
                            $sum: "$totalProducts"
                        },
                        orders: {
                            $sum: 1
                        }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        totalSales: 1,
                        products: 1,
                        orders: 1
                    }
                }
            ]),
            Product.aggregate([
                {
                    $unwind: "$size"
                },
                {
                    $unwind: "$size.color"
                },

                {
                    $group: {
                        _id: "$size.color.sku",
                        totalUnits: { $count: {} }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        totalUnits: 1
                    }
                }
            ])
        ])



        res.status(200).json({
            data: {
                ...orderStats[0],
                totalUnits: productStats.length
            }
        })
    } catch (e) {
        console.log(e)
        res.status(500).json({ message: `something wrong ${e}` })
    }
}



const stockAnalytics = async (req, res) => {
    try {
        const {
            search = '',
            sort = 'LOWEST_STOCK',
            status = 'ALL',
            page = 1,
            limit = 6,
        } = req.body || {}

        const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const LOW_STOCK_THRESHOLD = 5

        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 6))
        const safePage = Math.max(1, Number(page) || 1)
        const skip = (safePage - 1) * safeLimit

        const dataMatch = {}

        if (typeof search === 'string' && search.trim()) {
            const regex = { $regex: escapeRegex(search.trim()), $options: 'i' }
            dataMatch.$or = [{ name: regex }, { _id: regex }]
        }

        if (typeof status === 'string' && status.trim()) {
            const st = status.trim().toUpperCase()
            if (st === 'OUT_OF_STOCK') dataMatch.stock = { $lte: 0 }
            else if (st === 'LOW_STOCK') dataMatch.stock = { $gt: 0, $lte: LOW_STOCK_THRESHOLD }
            else if (st === 'HEALTHY') dataMatch.stock = { $gt: LOW_STOCK_THRESHOLD }
        }

        let sortStage = { stock: 1, _id: 1 }
        if (sort === 'HIGHEST_STOCK') sortStage = { stock: -1, _id: 1 }
        else if (sort === 'NAME') sortStage = { name: 1, _id: 1 }
        else if (sort === 'PRICE') sortStage = { price: -1, _id: 1 }

        const filterStages = Object.keys(dataMatch).length > 0 ? [{ $match: dataMatch }] : []

        const pipeline = [
            { $unwind: '$size' },
            { $unwind: '$size.color' },
            {
                $group: {
                    _id: '$size.color.sku',
                    name: { $first: '$name' },
                    stock: { $first: '$size.color.stock' },
                    price: { $first: '$size.price' },
                    image: { $first: { $arrayElemAt: ['$images', 0] } },
                    id: { $first: '$_id' },
                },
            },
            {
                $facet: {
                    data: [
                        ...filterStages,
                        { $sort: sortStage },
                        { $skip: skip },
                        { $limit: safeLimit },
                        {
                            $project: {
                                _id: 0,
                                id: 1,
                                name: 1,
                                stock: 1,
                                price: 1,
                                image: 1,
                                sku: '$_id',
                            },
                        },
                    ],
                    filteredTotal: [...filterStages, { $count: 'count' }],
                    totalStock: [{ $group: { _id: null, stock: { $sum: '$stock' } } }],
                    total: [{ $count: 'total' }],
                    lowStockCount: [
                        { $match: { stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } } },
                        { $count: 'count' },
                    ],
                    outOfStockCount: [
                        { $match: { stock: { $lte: 0 } } },
                        { $count: 'count' },
                    ],
                },
            },
        ]

        const [result] = await Product.aggregate(pipeline)

        const data = result?.data ?? []
        const totalSku = result?.total?.[0]?.total ?? 0
        const filteredTotal = result?.filteredTotal?.[0]?.count ?? 0
        const lowStockCount = result?.lowStockCount?.[0]?.count ?? 0
        const outOfStockCount = result?.outOfStockCount?.[0]?.count ?? 0
        const totalStock = result?.totalStock?.[0]?.stock ?? 0
        const totalPages = Math.ceil(filteredTotal / safeLimit)

        return res.status(200).json({
            data,
            totalSku,
            filteredTotal,
            lowStockCount,
            outOfStockCount,
            page: safePage,
            limit: safeLimit,
            totalPages,
            totalStock,
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: 'Failed to load stock analytics' })
    }
}



const updateStock = async (req, res) => {
    try {
        const { sku, stock } = req.body
        const { id } = req.params

        const article = await Product.findById(id)

        if (!article) {
            return res.status(404).json({ message: 'product does not exist in database' })
        }

        const sizeItme = article.size.find((item) => {
            return item?.color?.some((i) => i.sku === sku)
        })

        const variant = sizeItme?.color?.find((item) => item.sku === sku)

        if (variant?.stock === stock) {
            return res.status(400).json({ message: 'stocke already at this value' })
        }

        variant.stock = stock


        await article.save()

        res.status(200).json({ message: "stock updated..", data: article })


    } catch (error) {
        res.status(500).json({ message: `something wrong ${error}` })
    }
}

const AddProduct = async (req, res) => {
    try {
        const productData = req.body
        const newProduct = await Product.create(productData)
        if (newProduct) {
            res.status(201).json({
                success: true,
                message: 'product added successfully',
                data: newProduct
            })
        }

    } catch (e) {
        console.log(e)
        res.status(500).json({
            success: false,
            message: "something went wrong, try again"
        })
    }
}
const updateProduct = async (req, res) => {
    try {
        const productId = req.params.id
        const updatedDeatails = req.body
        const updatedProduct = await Product.findByIdAndUpdate(productId, updatedDeatails, { new: true })
        if (updateProduct) {
            res.status(200).json({
                success: true,
                message: "product updated succesfully",
                data: updatedProduct
            })
        } else {
            res.status(404).json({
                success: false,
                message: 'product not found, try different id'
            })
        }
    } catch (e) {
        console.log(e)
        res.status(500).json({
            success: false,
            message: "something went wrong, try again"
        })
    }
}
const deleteProduct = async (req, res) => {
    try {
        const productId = req.params.id
        const deletedProduct = await Product.findByIdAndDelete(productId)
        if (deletedProduct) {
            res.status(200).json({
                success: true,
                message: "product deleted succesfully",
                data: deletedProduct
            })
        }
    } catch (e) {
        console.log(e)
        res.status(500).json({
            success: false,
            message: "something went wrong, try again"
        })
    }
}

const orders = async (req, res) => {
    try {
        const { search, page, limit, status, payment } = req.body
        const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

        const safePage = Math.max(1, Number(page) || 1)
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10))
        const skip = (safePage - 1) * safeLimit
        const preMatch = {}
        if (typeof search === 'string' && search.trim()) {
            const regex = { $regex: escapeRegex(search.trim()), $options: 'i' }
            preMatch.$or = [
                { _orderIdStr: regex },
                { '_customer.name': regex },
                { '_customer.email': regex },
                { 'orderItems.sku': regex },
                { 'orderItems.name': regex },
                { 'shippingAddress.city': regex },
            ]
        }

        if (typeof status === 'string' && status.trim()) {
            const regex = status.trim().toUpperCase()
            if (regex === 'DELIVERED') preMatch.isDelevered = true
            if (regex === 'PENDING') preMatch.isDelevered = false
            if (regex === 'PAID') preMatch.isPaid = true
            if (regex === 'UNPAID') preMatch.isPaid = false
        }

        if (typeof payment === 'string' && payment.trim()) {
            const regex = `^${escapeRegex(payment.trim())}$`
            preMatch.paymentType = { $regex: regex, $options: 'i' }
        }

        const pipeline = []
        const filterMatch = Object.keys(preMatch).length > 0 ? [{ $match: preMatch }] : []
        pipeline.push(
            {
                $lookup: {
                    from: 'users',
                    localField: 'customerId',
                    foreignField: '_id',
                    as: '_customer'
                }
            },
            {
                $addFields: {
                    customer: {
                        $let: {
                            vars: { c: { $arrayElemAt: ['$_customer', 0] } },
                            in: { name: '$$c.name', email: '$$c.email' }
                        }
                    },
                    _orderIdStr: { $toString: '$_id' }
                }

            },
            {
                $facet: {
                    data: [
                        ...filterMatch,

                        { $skip: skip },
                        { $limit: safeLimit },
                        {
                            $project: {
                                _customer: 0,
                                _orderIdStr: 0,
                                paymentDetail: 0
                            }
                        }
                    ],
                    totalOrders: [
                        { $count: 'count' }
                    ],
                    filteredTotal: [
                        ...filterMatch,
                        { $count: 'count' }
                    ],
                    pendingOrders: [
                        { $match: { isDelevered: false } },
                        { $count: 'count' }
                    ],
                    deliveredOrders: [
                        { $match: { isDelevered: true } },
                        { $count: 'count' }
                    ],
                    paidOrders: [
                        { $match: { isPaid: true } },
                        { $count: 'count' }
                    ],
                    unpaidOrders: [
                        { $match: { isPaid: false } },
                        { $count: 'count' }
                    ],
                    revenue: [
                        { $match: { isPaid: true } },
                        {
                            $group: {
                                _id: null,
                                total: { $sum: '$totalPrice' }
                            }

                        }
                    ]


                }
            }
        )

        const [result] = await Order.aggregate(pipeline)
        const data = result?.data ?? []
        const filteredTotal = result?.filteredTotal?.[0]?.count ?? 0
        const totalOrders = result?.totalOrders?.[0]?.count ?? 0
        const pendingOrders = result?.pendingOrders?.[0]?.count ?? 0
        const deliveredOrders = result?.deliveredOrders?.[0]?.count ?? 0
        const paidOrders = result?.paidOrders?.[0]?.count ?? 0
        const unpaidOrders = result?.unpaidOrders?.[0]?.count ?? 0
        const totalRevenue = result?.revenue?.[0]?.total ?? 0
        const totalPages = Math.ceil(filteredTotal / safeLimit)

        res.status(200).json({
            data,
            total: filteredTotal,
            totalPages,
            page: safePage,
            limit: safeLimit,
            hasMore: safePage < totalPages,
            stats: {
                totalOrders,
                pendingOrders,
                deliveredOrders,
                unpaidOrders,
                totalRevenue
            }
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({ message: 'failed to load orders details' })
    }
}

const updateOrder = async (req, res) => {
    try {
        const { id } = req.params
        const { isPaid, isDelevered } = req.body

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({ message: 'invalid order id' })
        }
        const update = {}

        if (typeof isPaid === 'boolean') {
            update.isPaid = isPaid
            update.paidAt = isPaid ? new Date() : null
        }

        if (typeof isDelevered === 'boolean') {
            update.isDelevered = isDelevered
            update.deleveredAt = isDelevered ? new Date() : null
        }

        if (Object.keys(update).length === 0) {
            res.status(400).json({ message: 'no valid status field provided ' })
        }
        const updateOrder = await Order.findByIdAndUpdate(id, { $set: update }, { new: true }).select('-paymentDetails')

        if (!updateOrder) {
            res.status(404).json({ message: 'order not found' })
        }
        res.status(200).json({
            message: 'updated orders details',
            data: updateOrder
        })
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: 'failed to load update orders details' })
    }
}



// Route: QUERY /api/customers/admin
const adminCustomers = async (req, res) => {
    try {
        const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const {
            search = '',
            gender = 'ALL',
            filter = 'ALL',
            sort = 'NEWEST',
            page = 1,
            limit = 10,
        } = req.body || {}

        const safePage = Math.max(1, Number(page) || 1)
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10))
        const skip = (safePage - 1) * safeLimit

        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

        // Filter stage applied to table rows & filteredTotal (stats stay global)
        const dataMatch = {}

        if (
            typeof gender === 'string' &&
            gender.trim() &&
            gender.trim().toUpperCase() !== 'ALL'
        ) {
            dataMatch.gender = {
                $regex: `^${escapeRegex(gender.trim())}$`,
                $options: 'i',
            }
        }

        if (typeof filter === 'string' && filter.trim()) {
            const f = filter.trim().toUpperCase()
            if (f === 'WITH_ORDERS') dataMatch.totalOrders = { $gt: 0 }
            else if (f === 'NO_ORDERS') dataMatch.totalOrders = 0
            else if (f === 'NEW_THIS_MONTH') dataMatch.createdAt = { $gte: startOfMonth }
        }

        if (typeof search === 'string' && search.trim()) {
            const regex = { $regex: escapeRegex(search.trim()), $options: 'i' }
            dataMatch.$or = [
                { _userIdStr: regex },
                { name: regex },
                { email: regex },
                { street: regex },
                { city: regex },
                { state: regex },
                { _pincodeStr: regex },
            ]
        }

        let sortStage = { createdAt: -1, _id: -1 }
        if (sort === 'OLDEST') sortStage = { createdAt: 1, _id: 1 }
        else if (sort === 'MOST_ORDERS') sortStage = { totalOrders: -1, _id: -1 }
        else if (sort === 'HIGHEST_SPENT') sortStage = { totalSpent: -1, _id: -1 }
        else if (sort === 'NAME') sortStage = { name: 1, _id: 1 }

        const filterStages = Object.keys(dataMatch).length > 0 ? [{ $match: dataMatch }] : []

        const pipeline = [
            // Look up each user's orders (excluding sensitive fields like paymentDetail)
            {
                $lookup: {
                    from: 'orders',
                    let: { userId: '$_id' },
                    pipeline: [
                        { $match: { $expr: { $eq: ['$customerId', '$$userId'] } } },
                        { $sort: { createdAt: -1, _id: -1 } },
                        {
                            $project: {
                                _id: 1,
                                totalPrice: 1,
                                isPaid: 1,
                                isDelevered: 1,
                                createdAt: 1,
                            },
                        },
                    ],
                    as: '_orders',
                },
            },
            {
                $addFields: {
                    totalOrders: { $size: '$_orders' },
                    totalSpent: {
                        $sum: {
                            $map: {
                                input: {
                                    $filter: {
                                        input: '$_orders',
                                        as: 'ord',
                                        cond: { $eq: ['$$ord.isPaid', true] },
                                    },
                                },
                                as: 'paidOrd',
                                in: { $ifNull: ['$$paidOrd.totalPrice', 0] },
                            },
                        },
                    },
                    lastOrderDate: { $max: '$_orders.createdAt' },
                    recentOrders: { $slice: ['$_orders', 5] },
                    _userIdStr: { $toString: '$_id' },
                    _pincodeStr: { $toString: { $ifNull: ['$pincode', ''] } },
                },
            },
            {
                $facet: {
                    data: [
                        ...filterStages,
                        { $sort: sortStage },
                        { $skip: skip },
                        { $limit: safeLimit },
                        {
                            $project: {
                                // Never expose sensitive auth/OTP fields
                                password: 0,
                                resetotp: 0,
                                expiryotp: 0,
                                _orders: 0,
                                _userIdStr: 0,
                                _pincodeStr: 0,
                            },
                        },
                    ],
                    filteredTotal: [...filterStages, { $count: 'count' }],
                    totalCustomers: [{ $count: 'count' }],
                    activeCustomers: [
                        { $match: { totalOrders: { $gt: 0 } } },
                        { $count: 'count' },
                    ],
                    newThisMonth: [
                        { $match: { createdAt: { $gte: startOfMonth } } },
                        { $count: 'count' },
                    ],
                    revenue: [
                        { $group: { _id: null, total: { $sum: '$totalSpent' } } },
                    ],
                },
            },
        ]

        const [result] = await User.aggregate(pipeline)

        const data = result?.data ?? []
        const filteredTotal = result?.filteredTotal?.[0]?.count ?? 0
        const totalPages = Math.ceil(filteredTotal / safeLimit)

        return res.status(200).json({
            data,
            total: filteredTotal,
            page: safePage,
            limit: safeLimit,
            totalPages,
            hasMore: safePage < totalPages,
            stats: {
                totalCustomers: result?.totalCustomers?.[0]?.count ?? 0,
                activeCustomers: result?.activeCustomers?.[0]?.count ?? 0,
                newThisMonth: result?.newThisMonth?.[0]?.count ?? 0,
                totalRevenue: result?.revenue?.[0]?.total ?? 0,
            },
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: 'Failed to load customers' })
    }
}


module.exports = { adminCustomers, updateOrder, orders, adminProducts, similarProducts, updateStock, stockAnalytics, getOrders, deleteProduct, updateProduct, AddProduct, getProductById, getAllProducts, addToCart, addOrder, productAnalytics }
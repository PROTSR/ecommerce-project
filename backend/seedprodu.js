require('dotenv').config()
const mongoose = require('mongoose')
const Product = require('./models/products') // adjust path
const products = require('./product.json')

const seed = async () => {
    await mongoose.connect("mongodb://tsrbirade_db_user:tsrbirade0001@ac-raashn8-shard-00-00.xtrlaow.mongodb.net:27017,ac-raashn8-shard-00-01.xtrlaow.mongodb.net:27017,ac-raashn8-shard-00-02.xtrlaow.mongodb.net:27017/elite?ssl=true&replicaSet=atlas-rpm1gt-shard-0&authSource=admin&appName=Cluster0")

    const inserted = await Product.insertMany(products, { ordered: false })
    console.log(`Inserted ${inserted.length} products.`)
    await mongoose.disconnect()
}

seed().catch((err) => {
    console.error(err)
    process.exit(1)
})
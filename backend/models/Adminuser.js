const mongoose = require('mongoose')


const AdminUser = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    employee_code: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    gender: {
        type: String,
        required: true,
        enum: ["MALE", "FEMALE"]
    },
    street: {
        type: String,
        trim: true
    },
    state: {
        type: String,
        trim: true
    },
    city: {
        type: String,
        trim: true
    },
    pincode: {
        type: Number,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        trim: true
    },
    resetotp: { type: String },
    expiryotp: { type: Date }
}, { timestamps: true })

module.exports = mongoose.model('Admin_user', AdminUser)

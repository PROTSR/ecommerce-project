const express = require('express')
const { AdminRegister, AdminLogin, AdminResetPasswordMail, verifyOtp, ChangePassword, AdminData, AdminLogout, updateProfile } = require('../controllers/adminuserController')
const AdminMiddleware = require('../middleware/AdminMiddleware')
const Router = express.Router()


Router.post('/register', AdminRegister)
Router.post('/login', AdminLogin)
Router.post('/forgot-password', AdminResetPasswordMail)
Router.post('/otpverify', verifyOtp)
Router.post('/change-password', AdminMiddleware, ChangePassword)
Router.patch('/admin-profile', AdminMiddleware, updateProfile)
Router.post('/admin-logout', AdminLogout)
Router.get('/admin-profile', AdminMiddleware, AdminData)


module.exports = Router
const router = require('express').Router()
const c = require('../controllers/auth.controller')
const { registerValidator, loginValidator, resendValidator, resetPasswordValidator, deleteMeValidator, updateMeValidator } = require('../validators/auth.validators')
const validate = require('../middleware/validate')
const auth = require('../middleware/auth')
const limits = require('../middleware/limits')

router.post('/register', limits.email, registerValidator, validate, c.register)
router.post('/resend-verification', limits.email, resendValidator, validate, c.resendVerification)
router.post('/forgot-password', limits.email, resendValidator, validate, c.forgotPassword)
router.post('/reset-password', limits.newPassword, resetPasswordValidator, validate, c.resetPassword)
router.post('/login', limits.login, loginValidator, validate, c.login)
router.post('/logout', c.logout)
router.post('/refresh', c.refresh)
router.get('/me', auth, c.me)
router.patch('/me', auth, updateMeValidator, validate, c.updateMe)
router.delete('/me', auth, limits.passwordCheck(), deleteMeValidator, validate, c.deleteMe)

module.exports = router

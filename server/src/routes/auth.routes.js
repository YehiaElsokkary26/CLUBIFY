const router = require('express').Router()
const rateLimit = require('express-rate-limit')
const c = require('../controllers/auth.controller')
const { registerValidator, loginValidator, resendValidator, resetPasswordValidator, deleteMeValidator, updateMeValidator } = require('../validators/auth.validators')
const validate = require('../middleware/validate')
const auth = require('../middleware/auth')

// Slows down password guessing and mass sign-ups from one address
const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Generous in development so local testing doesn't lock you out
  limit: process.env.NODE_ENV === 'production' ? 30 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.' },
})

router.post('/register', credentialLimiter, registerValidator, validate, c.register)
router.post('/resend-verification', credentialLimiter, resendValidator, validate, c.resendVerification)
router.post('/forgot-password', credentialLimiter, resendValidator, validate, c.forgotPassword)
router.post('/reset-password', credentialLimiter, resetPasswordValidator, validate, c.resetPassword)
router.post('/login', credentialLimiter, loginValidator, validate, c.login)
router.post('/logout', c.logout)
router.post('/refresh', c.refresh)
router.get('/me', auth, c.me)
router.patch('/me', auth, updateMeValidator, validate, c.updateMe)
router.delete('/me', credentialLimiter, auth, deleteMeValidator, validate, c.deleteMe)

module.exports = router

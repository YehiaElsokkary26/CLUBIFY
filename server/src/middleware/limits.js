const { rateLimit, ipKeyGenerator } = require('express-rate-limit')
const { NODE_ENV } = require('../config/env')

// Counted over 15 minutes. Generous outside production so local testing doesn't
// lock you out.
function limiter(max, message, options) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: NODE_ENV === 'production' ? max : 1000,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message },
    ...options,
  })
}

const WAIT = 'Too many attempts. Please wait a few minutes and try again.'

// Students on campus Wi-Fi can share one address, so the tight limits are per
// account and only the loose ones are per address.
const account = (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || '').trim().toLowerCase()}`

// Only failures count, so signing in never uses up the limit
const login = [
  limiter(10, WAIT, { keyGenerator: account, skipSuccessfulRequests: true }),
  limiter(200, WAIT, { skipSuccessfulRequests: true }),
]

// Sign-up and the emailed links: a few per inbox
const email = [limiter(5, WAIT, { keyGenerator: account }), limiter(100, WAIT)]

const newPassword = limiter(100, WAIT)

// These go after `auth`, and are counted per signed-in user
const perUser = (max, message, options) => limiter(max, message, { keyGenerator: (req) => req.user.id, ...options })
const passwordCheck = () => perUser(10, WAIT, { skipSuccessfulRequests: true })
const uploads = (what) => perUser(60, `Too many ${what}. Please wait a few minutes and try again.`)

module.exports = { login, email, newPassword, passwordCheck, uploads }

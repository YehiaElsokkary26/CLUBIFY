const express = require('express')
const rateLimit = require('express-rate-limit')
const { param } = require('express-validator')
const auth = require('../middleware/auth')
const requireClubAdmin = require('../middleware/requireClubAdmin')
const requireSelf = require('../middleware/requireSelf')
const validate = require('../middleware/validate')
const { savePicture } = require('../services/pictures.service')
const { sendSuccess, sendError } = require('../utils/response')

const router = express.Router()

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 60 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many uploads. Please wait a few minutes and try again.' },
})

// The request body is the picture itself. Read only after the sender is checked.
const readFile = express.raw({ type: () => true, limit: '2mb' })

const upload = (folder) => async (req, res) =>
  sendSuccess(res, { url: await savePicture(folder(req), req.body) }, 201)

const clubRoute = (path) => router.post(
  `/${path}/:clubId`, limiter, auth, param('clubId').isUUID().withMessage('Invalid club id'), validate,
  requireClubAdmin('clubId'), readFile, upload((req) => `clubs/${req.params.clubId}`)
)
clubRoute('club-logo')
clubRoute('club-cover')

router.post(
  '/avatar/:userId', limiter, auth, param('userId').isUUID().withMessage('Invalid user id'), validate,
  requireSelf('userId'), readFile, upload((req) => `avatars/${req.params.userId}`)
)

router.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return sendError(res, 'That picture is too big (2 MB at most)', 413)
  return next(err)
})

module.exports = router

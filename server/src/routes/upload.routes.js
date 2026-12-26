const express = require('express')
const { param } = require('express-validator')
const auth = require('../middleware/auth')
const limits = require('../middleware/limits')
const requireClubAdmin = require('../middleware/requireClubAdmin')
const requireSelf = require('../middleware/requireSelf')
const validate = require('../middleware/validate')
const { savePicture } = require('../services/pictures.service')
const { sendSuccess, sendError } = require('../utils/response')

const router = express.Router()

const limiter = limits.uploads('uploads')

// The request body is the picture itself. Read only after the sender is checked.
const readFile = express.raw({ type: () => true, limit: '2mb' })

const upload = (folder) => async (req, res) =>
  sendSuccess(res, { url: await savePicture(folder(req), req.body) }, 201)

const clubRoute = (path, subfolder = '') => router.post(
  `/${path}/:clubId`, auth, limiter, param('clubId').isUUID().withMessage('Invalid club id'), validate,
  requireClubAdmin('clubId'), readFile, upload((req) => `clubs/${req.params.clubId}${subfolder}`)
)
clubRoute('club-logo')
clubRoute('club-cover')
clubRoute('post-cover', '/posts')

router.post(
  '/avatar/:userId', auth, limiter, param('userId').isUUID().withMessage('Invalid user id'), validate,
  requireSelf('userId'), readFile, upload((req) => `avatars/${req.params.userId}`)
)

router.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return sendError(res, 'That picture is too big (2 MB at most)', 413)
  return next(err)
})

module.exports = router

const router = require('express').Router()
const { optionalAuth } = require('../middleware/auth')
const { getBootstrap } = require('../services/bootstrap.service')
const { sendSuccess } = require('../utils/response')

// GET /api/bootstrap — the app's start-up data (works signed in or as a guest)
router.get('/', optionalAuth, async (req, res) => sendSuccess(res, await getBootstrap(req.user)))

module.exports = router

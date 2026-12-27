// Following a sport. What a student follows is part of GET /api/bootstrap.
const express = require('express')
const router = express.Router()
const { param } = require('express-validator')
const s = require('../services/tryouts.service')
const auth = require('../middleware/auth')
const validate = require('../middleware/validate')
const { SPORTS } = require('../validators/events.validators')
const { sendSuccess } = require('../utils/response')

const sport = [auth, param('sport').isIn(SPORTS).withMessage('Unknown sport'), validate]

router.post('/:sport/follow', sport, async (req, res) => sendSuccess(res, await s.follow(req.user.id, req.params.sport)))
router.delete('/:sport/follow', sport, async (req, res) => sendSuccess(res, await s.unfollow(req.user.id, req.params.sport)))

module.exports = router

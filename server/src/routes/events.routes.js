// University events. Reading them is part of GET /api/bootstrap.
const express = require('express')
const router = express.Router()
const s = require('../services/universityEvents.service')
const tryouts = require('../services/tryouts.service')
const auth = require('../middleware/auth')
const requireEventEditor = require('../middleware/requireEventEditor')
const validate = require('../middleware/validate')
const v = require('../validators/events.validators')
const { sendSuccess } = require('../utils/response')

const editor = [auth, requireEventEditor]

router.post('/', editor, v.addEventValidator, validate, async (req, res) =>
  sendSuccess(res, { event: await s.add(req.body) }, 201))
router.patch('/:eventId', editor, v.updateEventValidator, validate, async (req, res) =>
  sendSuccess(res, { event: await s.update(req.params.eventId, req.body) }))
router.delete('/:eventId', editor, v.eventIdValidator, validate, async (req, res) =>
  sendSuccess(res, await s.remove(req.params.eventId)))

// Any signed-in account, for any coming event
router.post('/:eventId/reminder', auth, v.eventIdValidator, validate, async (req, res) =>
  sendSuccess(res, await tryouts.remind(req.user.id, req.params.eventId)))
router.delete('/:eventId/reminder', auth, v.eventIdValidator, validate, async (req, res) =>
  sendSuccess(res, await tryouts.forget(req.user.id, req.params.eventId)))

module.exports = router

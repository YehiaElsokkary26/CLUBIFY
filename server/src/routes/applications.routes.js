const router = require('express').Router()
const { body, param } = require('express-validator')
const s = require('../services/applications.service')
const auth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const requireClubAdmin = require('../middleware/requireClubAdmin')
const { isClubAdmin } = require('../middleware/requireClubAdmin')
const validate = require('../middleware/validate')
const { sendSuccess, sendError } = require('../utils/response')

// A student's own applications
router.get('/my', auth, async (req, res) =>
  sendSuccess(res, { applications: await s.listForStudent(req.user.id) }))

// All applications to a club (its admins only)
router.get('/club/:clubId', auth, param('clubId').isUUID(), validate, requireClubAdmin('clubId'), async (req, res) =>
  sendSuccess(res, { applications: await s.listForClubs([req.params.clubId]) }))

// Apply to a committee of a club
router.post(
  '/club/:clubId',
  auth,
  requireRole('student'),
  param('clubId').isUUID(),
  body('id').optional().isUUID(),
  body('committeeId').optional({ values: 'falsy' }).isUUID().withMessage('Choose a committee'),
  validate,
  async (req, res) =>
    sendSuccess(res, { application: await s.apply(req.user.id, req.params.clubId, req.body) }, 201)
)

// Book (or move) the interview slot for your application
router.post(
  '/:id/select-slot',
  auth,
  param('id').isUUID(),
  body('slotId').isUUID().withMessage('Choose a slot'),
  validate,
  async (req, res) => sendSuccess(res, await s.selectSlot(req.user.id, req.params.id, req.body.slotId))
)

// Accept / reject (admins of the application's club only)
router.patch(
  '/:id/status',
  auth,
  param('id').isUUID(),
  body('status').isIn(['pending', 'interview_scheduled', 'accepted', 'rejected', 'waitlisted']).withMessage('Invalid status'),
  validate,
  async (req, res) => {
    const clubId = await s.clubIdOf(req.params.id)
    if (!(await isClubAdmin(req.user, clubId))) return sendError(res, 'You do not manage this club', 403)
    return sendSuccess(res, { application: await s.updateStatus(req.params.id, req.body.status, req.user.id) })
  }
)

module.exports = router

const express = require('express')
const rateLimit = require('express-rate-limit')
const router = express.Router()
const s = require('../services/clubs.service')
const posts = require('../services/posts.service')
const postFiles = require('../services/postFiles.service')
const auth = require('../middleware/auth')
const { optionalAuth } = require('../middleware/auth')
const requireClubAdmin = require('../middleware/requireClubAdmin')
const { isClubAdmin } = require('../middleware/requireClubAdmin')
const validate = require('../middleware/validate')
const v = require('../validators/clubs.validators')
const { toSlot } = require('../utils/mappers')
const { sendSuccess, sendError } = require('../utils/response')

const admin = [auth, requireClubAdmin('id')]

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 60 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many uploads. Please wait a few minutes and try again.' },
})
// The request body is the file itself. Read only after the sender is checked.
const readFile = express.raw({ type: () => true, limit: '8mb' })

// ── Public ────────────────────────────────────────────────────────────────
router.get('/', async (req, res) => sendSuccess(res, { clubs: await s.listClubs() }))

router.get('/:id/slots', optionalAuth, v.clubId, validate, async (req, res) => {
  const canSeeBookers = await isClubAdmin(req.user, req.params.id)
  const slots = (await s.listSlots(req.params.id)).map((row) => {
    const slot = toSlot(row)
    if (!canSeeBookers && row.booked_by !== req.user?.id) delete slot.bookedByStudentId
    return slot
  })
  return sendSuccess(res, { slots })
})

router.get('/:idOrSlug', async (req, res) => sendSuccess(res, { club: await s.getClub(req.params.idOrSlug) }))

// ── Signed-in students ────────────────────────────────────────────────────
router.post('/:id/follow', auth, v.clubId, validate, async (req, res) =>
  sendSuccess(res, await s.follow(req.params.id, req.user.id)))
router.delete('/:id/follow', auth, v.clubId, validate, async (req, res) =>
  sendSuccess(res, await s.unfollow(req.params.id, req.user.id)))

// ── Club admins (of this club only) ───────────────────────────────────────
router.patch('/:id', admin, v.updateClubValidator, validate, async (req, res) =>
  sendSuccess(res, { club: await s.updateClub(req.params.id, req.body) }))

router.patch('/:id/recruiting', admin, v.recruitingValidator, validate, async (req, res) =>
  sendSuccess(res, { club: await s.updateClub(req.params.id, { isRecruiting: req.body.isRecruiting }) }))

router.post('/:id/events', admin, v.addEventValidator, validate, async (req, res) =>
  sendSuccess(res, { event: await s.addEvent(req.params.id, req.body) }, 201))
router.patch('/:id/events/:eventId', admin, v.updateEventValidator, validate, async (req, res) =>
  sendSuccess(res, { event: await s.updateEvent(req.params.id, req.params.eventId, req.body) }))
router.delete('/:id/events/:eventId', admin, v.eventIdValidator, validate, async (req, res) =>
  sendSuccess(res, await s.deleteEvent(req.params.id, req.params.eventId)))

router.post('/:id/slots', admin, v.addSlotValidator, validate, async (req, res) =>
  sendSuccess(res, { slot: await s.addSlot(req.params.id, req.body) }, 201))
router.delete('/:id/slots/:slotId', admin, v.slotIdValidator, validate, async (req, res) =>
  sendSuccess(res, await s.deleteSlot(req.params.id, req.params.slotId)))

router.post('/:id/posts', admin, v.addPostValidator, validate, async (req, res) =>
  sendSuccess(res, { post: await posts.addPost(req.params.id, req.body, req.user) }, 201))
router.patch('/:id/posts/:postId', admin, v.updatePostValidator, validate, async (req, res) =>
  sendSuccess(res, { post: await posts.updatePost(req.params.id, req.params.postId, req.body) }))
router.delete('/:id/posts/:postId', admin, v.postIdValidator, validate, async (req, res) =>
  sendSuccess(res, await posts.deletePost(req.params.id, req.params.postId)))

// ── Files on posts ────────────────────────────────────────────────────────
router.get('/:id/posts/:postId/files', optionalAuth, v.postIdValidator, validate, async (req, res) =>
  sendSuccess(res, { files: await postFiles.listFiles(req.params.id, req.params.postId, req.user) }))
router.post('/:id/posts/:postId/files', uploadLimiter, admin, v.addFileValidator, validate, readFile, async (req, res) =>
  sendSuccess(res, { file: await postFiles.addFile(req.params.id, req.params.postId, req.query.name, req.body) }, 201))
router.delete('/:id/posts/:postId/files/:fileId', admin, v.fileIdValidator, validate, async (req, res) =>
  sendSuccess(res, await postFiles.removeFile(req.params.id, req.params.postId, req.params.fileId)))

router.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return sendError(res, 'That file is too big (8 MB at most)', 413)
  return next(err)
})

module.exports = router

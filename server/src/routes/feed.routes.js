const router = require('express').Router()
const { param, query } = require('express-validator')
const auth = require('../middleware/auth')
const { optionalAuth } = require('../middleware/auth')
const validate = require('../middleware/validate')
const feedService = require('../services/feed.service')
const postsService = require('../services/posts.service')
const { sendSuccess } = require('../utils/response')

// GET /api/feed?filter=all|today|events|recruiting|<category>&cursor=0&limit=20
router.get('/', optionalAuth,
  query('cursor').optional().isInt({ min: 0 }), query('limit').optional().isInt({ min: 1, max: 50 }),
  query('filter').optional().isString().isLength({ max: 40 }), validate,
  async (req, res) => sendSuccess(res, await feedService.getFeed({ ...req.query, userId: req.user?.id })))

// Saved cards
const saveParams = [param('kind').isIn(['event', 'post']), param('itemId').isUUID(), validate]
router.get('/saves', auth, async (req, res) => sendSuccess(res, { saves: await postsService.listSaves(req.user.id) }))
router.post('/saves/:kind/:itemId', auth, ...saveParams, async (req, res) =>
  sendSuccess(res, await postsService.save(req.user.id, req.params.kind, req.params.itemId)))
router.delete('/saves/:kind/:itemId', auth, ...saveParams, async (req, res) =>
  sendSuccess(res, await postsService.unsave(req.user.id, req.params.kind, req.params.itemId)))

module.exports = router

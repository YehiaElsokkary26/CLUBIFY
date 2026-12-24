const router = require('express').Router()
const { sendError } = require('../utils/response')

// Image uploads are turned off until they are stored in Supabase Storage.
// The old handlers wrote files to local disk, trusted the MIME type the
// client sent, and stored nothing. Admins paste image URLs in the meantime.
const notAvailable = (req, res) => sendError(res, 'Image uploads are not available yet. Paste an image URL instead.', 501)

router.post('/club-logo/:clubId', notAvailable)
router.post('/club-cover/:clubId', notAvailable)
router.post('/avatar/:userId', notAvailable)

module.exports = router

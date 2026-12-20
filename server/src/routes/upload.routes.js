const router = require('express').Router()
const c = require('../controllers/upload.controller')
const auth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const upload = require('../config/multer')
const requireClubAdmin = require('../middleware/requireClubAdmin')
const requireSelf = require('../middleware/requireSelf')

const adminRoles = requireRole('club_admin', 'super_admin')

router.post('/club-logo/:clubId', auth, adminRoles, requireClubAdmin('clubId'), upload.single('file'), c.uploadClubLogo)
router.post('/club-cover/:clubId', auth, adminRoles, requireClubAdmin('clubId'), upload.single('file'), c.uploadClubCover)
router.post('/avatar/:userId', auth, requireSelf('userId'), upload.single('file'), c.uploadAvatar)

module.exports = router

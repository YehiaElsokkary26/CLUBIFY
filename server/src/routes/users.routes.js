const router = require('express').Router()
const c = require('../controllers/users.controller')
const auth = require('../middleware/auth')
const validate = require('../middleware/validate')
const requireSelf = require('../middleware/requireSelf')
const { updateProfileValidator, preferencesValidator } = require('../validators/users.validators')

router.get('/:id', auth, requireSelf('id'), c.getById)
router.put('/:id', auth, requireSelf('id'), updateProfileValidator, validate, c.update)
router.get('/:id/activity', auth, requireSelf('id'), c.getActivity)
router.post('/:id/onboarding', auth, requireSelf('id'), c.completeOnboarding)
router.post('/:id/favorites/:clubId', auth, requireSelf('id'), c.addFavorite)
router.get('/:id/favorites', auth, requireSelf('id'), c.getFavorites)
router.get('/:id/preferences', auth, requireSelf('id'), c.getPreferences)
router.patch('/:id/preferences', auth, requireSelf('id'), preferencesValidator, validate, c.updatePreferences)

module.exports = router

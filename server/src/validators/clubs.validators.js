const { body, param, query } = require('express-validator')

const CATEGORIES = ['Technology', 'Business', 'Arts', 'Sports', 'Academic', 'Media', 'Community']
// Tryouts are for the university's teams, so clubs don't have them
const EVENT_TYPES = ['Workshop', 'Social', 'Competition', 'Meeting', 'Talk', 'Bazaar', 'Career', 'Concert']

const str = (field, max) => body(field).optional({ values: 'null' }).isString().isLength({ max }).withMessage(`${field} is too long`)

const clubId = param('id').isUUID().withMessage('Invalid club id')

const updateClubValidator = [
  clubId,
  body('name').optional().trim().notEmpty().isLength({ max: 120 }),
  body('category').optional().isIn(CATEGORIES).withMessage('Unknown category'),
  str('logo', 2000), str('coverImage', 2000),
  str('description', 5000), str('mission', 5000), str('whoShouldJoin', 5000),
  body('contactEmail').optional({ values: 'falsy' }).isEmail().withMessage('Contact email is not valid'),
  body('socialLinks').optional().isObject(),
  body('socialLinks.*').optional({ values: 'falsy' }).isString().isLength({ max: 500 }),
  body('tags').optional().isArray({ max: 30 }),
  body('tags.*').isString().isLength({ max: 40 }),
  body('isRecruiting').optional().isBoolean({ strict: true }),
  body('recruitmentDeadline').optional({ values: 'null' }).isISO8601().withMessage('Deadline must be a date'),
  body('spotsLeft').optional({ values: 'null' }).isInt({ min: 0, max: 10000 }),
  body('founded').optional({ values: 'null' }).isInt({ min: 1900, max: 2100 }),
  body('spotlightContent').optional().isObject(),
]

const recruitingValidator = [clubId, body('isRecruiting').isBoolean({ strict: true }).withMessage('isRecruiting must be true or false')]

const eventFields = (required) => [
  required
    ? body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 })
    : body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  required
    ? body('date').isISO8601().withMessage('Date is required (YYYY-MM-DD)')
    : body('date').optional().isISO8601(),
  body('type').optional().isIn(EVENT_TYPES).withMessage('Unknown event type'),
  str('time', 40), str('location', 200), str('description', 5000), str('image', 2000),
]

const addEventValidator = [clubId, body('id').optional().isUUID(), ...eventFields(true)]
const updateEventValidator = [clubId, param('eventId').isUUID(), ...eventFields(false)]
const eventIdValidator = [clubId, param('eventId').isUUID()]

const addSlotValidator = [
  clubId,
  body('id').optional().isUUID(),
  body('datetime').isISO8601().withMessage('datetime must be an ISO date-time'),
  body('committeeId').optional({ values: 'falsy' }).isUUID(),
]
const slotIdValidator = [clubId, param('slotId').isUUID()]

const postFields = (required) => [
  required
    ? body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 })
    : body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  required
    ? body('body').trim().notEmpty().withMessage('Write something for the post').isLength({ max: 5000 })
    : body('body').optional().trim().notEmpty().isLength({ max: 5000 }),
  body('targetAudience').optional().isIn(['All', 'Members']),
  str('imageUrl', 2000),
]
const addPostValidator = [clubId, body('id').optional().isUUID(), ...postFields(true)]
const updatePostValidator = [clubId, param('postId').isUUID(), ...postFields(false)]
const postIdValidator = [clubId, param('postId').isUUID()]
const addFileValidator = [
  ...postIdValidator,
  query('name').isString().isLength({ min: 1, max: 200 }).withMessage('The file needs a name of at most 200 characters'),
]
const fileIdValidator = [...postIdValidator, param('fileId').isUUID()]

module.exports = {
  addPostValidator, updatePostValidator, postIdValidator, addFileValidator, fileIdValidator,
  clubId, updateClubValidator, recruitingValidator,
  addEventValidator, updateEventValidator, eventIdValidator,
  addSlotValidator, slotIdValidator,
}

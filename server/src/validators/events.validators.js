const { body, param } = require('express-validator')

const UNIVERSITY_EVENT_TYPES = ['Bazaar', 'Fair', 'Talk', 'Workshop', 'Career', 'Concert', 'Social', 'Competition', 'Tryout', 'Trip']
const GENRES = ['Technical', 'Fun', 'Career', 'Sports', 'Other']
const SPORTS = ['Football', 'Basketball', 'Other']
const TEAMS = ['Men', 'Women']

const str = (field, max) => body(field).optional({ values: 'null' }).isString().isLength({ max }).withMessage(`${field} is too long`)
const day = (chain, message) => chain.matches(/^\d{4}-\d{2}-\d{2}$/).withMessage(message).bail().isISO8601({ strict: true }).withMessage(message)

const eventId = param('eventId').isUUID().withMessage('Invalid event id')

// Digits with the country code, as WhatsApp links need. 01… is an Egyptian mobile.
const phone = (value) => {
  const digits = String(value).replace(/[\s()+-]/g, '')
  return /^01\d{9}$/.test(digits) ? `2${digits}` : digits
}

const eventFields = (required) => {
  const need = (field) => (required ? body(field) : body(field).optional())
  return [
    need('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
    day(need('date'), 'Date is required (YYYY-MM-DD)'),
    need('type').isIn(UNIVERSITY_EVENT_TYPES).withMessage('Choose a type'),
    // Trips are listed apart from the genres
    need('genre').if((_, { req }) => req.body.type !== 'Trip').isIn(GENRES).withMessage('Choose a genre'),
    body('genre').optional({ values: 'falsy' }).isIn(GENRES).withMessage('Choose a genre'),
    str('price', 100), str('included', 1000), str('organiser', 120), str('licence', 60),
    day(body('endDate').optional({ values: 'falsy' }), 'End date must look like YYYY-MM-DD'),
    body('whatsapp').optional({ values: 'falsy' }).customSanitizer(phone).matches(/^\d{8,15}$/).withMessage('WhatsApp number is not valid'),
    body('sport').optional({ values: 'falsy' }).isIn(SPORTS).withMessage('Unknown sport'),
    body('team').optional({ values: 'falsy' }).isIn(TEAMS).withMessage('Unknown team'),
    str('time', 40), str('location', 200), str('description', 5000), str('image', 2000),
    day(body('signupDeadline').optional({ values: 'falsy' }), 'Registration date must look like YYYY-MM-DD'),
    // Only web links: the app will show this as a button
    body('link').optional({ values: 'falsy' })
      .isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Registration link must start with http:// or https://')
      .isLength({ max: 2000 }),
  ]
}

module.exports = {
  SPORTS,
  addEventValidator: [body('id').optional().isUUID(), ...eventFields(true)],
  updateEventValidator: [eventId, ...eventFields(false)],
  eventIdValidator: [eventId],
}

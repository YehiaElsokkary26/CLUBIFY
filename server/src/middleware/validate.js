const { validationResult } = require('express-validator')

module.exports = function validate(req, res, next) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    const list = errors.array()
    return res.status(422).json({ success: false, message: list[0].msg, errors: list })
  }
  next()
}

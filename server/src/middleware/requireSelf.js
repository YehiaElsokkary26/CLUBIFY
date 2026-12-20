const { sendError } = require('../utils/response')

// For /users/:id routes: only that user (or a super admin) may use them.
function requireSelf(param = 'id') {
  return function (req, res, next) {
    if (req.user && (req.user.id === req.params[param] || req.user.role === 'super_admin')) return next()
    return sendError(res, 'You can only access your own account', 403)
  }
}

module.exports = requireSelf

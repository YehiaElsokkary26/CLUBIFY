const { verifyAccessToken } = require('../utils/jwt')
const { sendError } = require('../utils/response')

function readToken(req) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) return null
  return header.slice(7)
}

// Requires a valid access token; sets req.user = { id, role }.
function auth(req, res, next) {
  const token = readToken(req)
  if (!token) return sendError(res, 'No token provided', 401)
  try {
    req.user = verifyAccessToken(token)
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') return sendError(res, 'Token expired', 401)
    return sendError(res, 'Invalid token', 401)
  }
}

// Guests (no token) carry on without req.user. A token that is sent must be
// valid, so an expired one gets 401 and the app knows to refresh it.
function optionalAuth(req, res, next) {
  if (!readToken(req)) return next()
  return auth(req, res, next)
}

module.exports = auth
module.exports.optionalAuth = optionalAuth

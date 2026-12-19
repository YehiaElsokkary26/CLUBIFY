const authService = require('../services/auth.service')
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt')
const { sendSuccess, sendError } = require('../utils/response')
const { NODE_ENV } = require('../config/env')
const supabase = require('../config/supabase')

// In production the app and API usually live on different sites, which needs
// SameSite=None; Secure for the refresh cookie to be sent.
const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: NODE_ENV === 'production' ? 'none' : 'lax',
  secure: NODE_ENV === 'production',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

function setRefreshCookie(res, user, role) {
  res.cookie('refreshToken', signRefreshToken({ id: user.id, role }), COOKIE_OPTS)
}

async function register(req, res) {
  const { session, role } = await authService.register(req.body)
  setRefreshCookie(res, session.user, role)
  return sendSuccess(res, session, 201)
}

async function login(req, res) {
  const { session, role } = await authService.login(req.body)
  setRefreshCookie(res, session.user, role)
  return sendSuccess(res, session)
}

async function logout(req, res) {
  res.clearCookie('refreshToken', { ...COOKIE_OPTS, maxAge: undefined })
  return sendSuccess(res, { message: 'Logged out' })
}

async function refresh(req, res) {
  const token = req.cookies.refreshToken
  if (!token) return sendError(res, 'No refresh token', 401)
  let decoded
  try {
    decoded = verifyRefreshToken(token)
  } catch {
    return sendError(res, 'Invalid or expired refresh token', 401)
  }
  // Re-read the role so a changed role takes effect on the next refresh
  const { data: profile } = await supabase.from('profiles').select('id, role').eq('id', decoded.id).maybeSingle()
  if (!profile) return sendError(res, 'User not found', 401)
  return sendSuccess(res, { accessToken: signAccessToken({ id: profile.id, role: profile.role }) })
}

async function me(req, res) {
  const { user } = await authService.getUser(req.user.id)
  return sendSuccess(res, { user })
}

async function updateMe(req, res) {
  const user = await authService.updateMe(req.user.id, req.body)
  return sendSuccess(res, { user })
}

module.exports = { register, login, logout, refresh, me, updateMe }

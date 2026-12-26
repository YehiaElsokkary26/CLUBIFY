const authService = require('../services/auth.service')
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt')
const { sendSuccess, sendError } = require('../utils/response')
const { NODE_ENV } = require('../config/env')
const supabase = require('../config/supabase')

// The server serves the app too, so the refresh cookie never needs to travel
// from another site. (Locally, two ports of localhost count as one site.)
const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: NODE_ENV === 'production',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

// tv is the user's token_version: once it moves on (logout, password
// change), every refresh token issued before stops working.
function setRefreshCookie(res, user, role, tokenVersion) {
  res.cookie('refreshToken', signRefreshToken({ id: user.id, role, tv: tokenVersion }), COOKIE_OPTS)
}

// No session until the email is confirmed; the client shows "check your inbox".
async function register(req, res) {
  const result = await authService.register(req.body, req.ip)
  return sendSuccess(res, result, 202)
}

async function resendVerification(req, res) {
  return sendSuccess(res, await authService.resendVerification(req.body, req.ip))
}

async function forgotPassword(req, res) {
  return sendSuccess(res, authService.forgotPassword(req.body, req.ip))
}

async function resetPassword(req, res) {
  const result = await authService.resetPassword(req.body, req.ip)
  res.clearCookie('refreshToken', { ...COOKIE_OPTS, maxAge: undefined })
  return sendSuccess(res, result)
}

async function login(req, res) {
  const { session, role, tokenVersion } = await authService.login(req.body, req.ip)
  setRefreshCookie(res, session.user, role, tokenVersion)
  return sendSuccess(res, session)
}

async function logout(req, res) {
  // Revoke the refresh token by moving token_version on. Only moves it if the
  // cookie is still current, so replaying an old cookie changes nothing.
  // This signs the user out on every device.
  const token = req.cookies.refreshToken
  if (token) {
    try {
      const { id, tv } = verifyRefreshToken(token)
      if (Number.isInteger(tv)) {
        await supabase.from('profiles').update({ token_version: tv + 1 }).eq('id', id).eq('token_version', tv)
      }
    } catch {
      // Expired or invalid: nothing to revoke
    }
  }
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
  // Re-read the role so a changed role takes effect on the next refresh, and
  // refuse tokens issued before the last logout or password change.
  const { data: profile } = await supabase.from('profiles').select('id, role, token_version').eq('id', decoded.id).maybeSingle()
  if (!profile) return sendError(res, 'User not found', 401)
  if (decoded.tv !== profile.token_version) return sendError(res, 'Session ended. Please sign in again.', 401)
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

async function deleteMe(req, res) {
  const result = await authService.deleteAccount(req.user.id, req.body.password, req.ip)
  res.clearCookie('refreshToken', { ...COOKIE_OPTS, maxAge: undefined })
  return sendSuccess(res, result)
}

module.exports = { register, resendVerification, forgotPassword, resetPassword, login, logout, refresh, me, updateMe, deleteMe }

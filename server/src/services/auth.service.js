const supabase = require('../config/supabase')
const { createAuthClient } = require('../config/supabase')
const { signAccessToken } = require('../utils/jwt')
const { toUser, fromProfileUpdates } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')
const { removePicture, removeAllPictures } = require('./pictures.service')
const { CLIENT_URL } = require('../config/env')

const GUC_EMAIL_RE = /@(student\.)?guc\.edu\.eg$/i

// Profile plus what the app keeps on the user: followed clubs and, for
// admins, the club they manage.
async function getUser(userId) {
  const [{ data: profile, error }, { data: follows }, { data: managed }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('club_follows').select('club_id').eq('user_id', userId),
    supabase.from('club_admins').select('club_id').eq('user_id', userId).limit(1),
  ])
  if (error) throw dbError(error)
  if (!profile) throw httpError(404, 'User not found')
  return {
    profile,
    user: toUser(profile, {
      joinedClubs: (follows || []).map((f) => f.club_id),
      managedClubId: managed?.[0]?.club_id,
    }),
  }
}

// { session } is what the client gets; role and tokenVersion go in the
// refresh cookie.
function session(profile, user) {
  return {
    session: { user, accessToken: signAccessToken({ id: profile.id, role: profile.role }) },
    role: profile.role,
    tokenVersion: profile.token_version ?? 0,
  }
}

// Where the confirmation email's link sends people back to in the app
function verifyRedirect() {
  return `${CLIENT_URL[0]}/login?verified=1`
}

// Creates the account and emails a confirmation link. No session is
// returned: the user signs in once they've confirmed. The answer is the same
// whether or not the address already had an account, so sign-up can't be
// used to find out who has one.
async function register({ name, email, password, studentId, faculty, year }, ip) {
  email = String(email).trim().toLowerCase()
  if (!GUC_EMAIL_RE.test(email)) throw httpError(400, 'Only GUC email addresses are allowed')

  const { data, error } = await createAuthClient(ip).auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: verifyRedirect() },
  })
  if (error) {
    if (error.status === 429) throw httpError(429, 'Too many emails sent. Please wait a few minutes and try again.')
    console.error('[auth] signUp', error.message)
    throw httpError(400, 'Could not create the account')
  }

  // A new account has an identity; an address that already had one gets a
  // placeholder user, which we leave alone.
  const isNew = data?.user?.identities?.length > 0
  if (isNew) {
    // The on_auth_user_created trigger made the profile; add the optional details.
    const extra = {}
    if (studentId) extra.guc_id = studentId
    if (faculty) extra.faculty = faculty
    if (year) extra.year = Number(year)
    if (Object.keys(extra).length) {
      const { error: upErr } = await supabase.from('profiles').update(extra).eq('id', data.user.id)
      if (upErr) throw dbError(upErr)
    }
  }

  return { pendingVerification: true, email }
}

// Sends the confirmation email again. Always answers the same way.
async function resendVerification({ email }, ip) {
  email = String(email).trim().toLowerCase()
  const { error } = await createAuthClient(ip).auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: verifyRedirect() },
  })
  if (error?.status === 429) throw httpError(429, 'Too many emails sent. Please wait a few minutes and try again.')
  if (error) console.error('[auth] resend', error.message)
  return { sent: true }
}

// How long after clicking the emailed link the new password may be chosen
const RESET_WINDOW_SECONDS = 60 * 60

// Addresses that asked for a reset link in the last minute. Supabase has its own
// limit, but two requests at the same moment get past it: two emails go out and
// only the newer link works.
const recentlyEmailed = new Set()

// Emails a link for choosing a new password. It doesn't wait for Supabase and
// always answers the same way, so it can't be used to find out who has an
// account (Supabase's errors and timing differ for real addresses).
function forgotPassword({ email }, ip) {
  email = String(email).trim().toLowerCase()
  if (recentlyEmailed.has(email)) return { sent: true }
  recentlyEmailed.add(email)
  setTimeout(() => recentlyEmailed.delete(email), 60 * 1000).unref()
  createAuthClient(ip).auth
    .resetPasswordForEmail(email, { redirectTo: `${CLIENT_URL[0]}/reset-password` })
    .then(({ error }) => { if (error) console.error('[auth] reset email', error.message) })
    .catch((err) => console.error('[auth] reset email', err.message))
  return { sent: true }
}

// True if the token came from clicking an emailed link a short while ago.
// Call only after Supabase has verified the token.
function fromEmailLink(token) {
  const { amr = [] } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
  const oldest = Date.now() / 1000 - RESET_WINDOW_SECONDS
  return amr.some((a) => (a.method === 'otp' || a.method === 'recovery') && a.timestamp >= oldest)
}

// Sets a new password for whoever opened the emailed link. A token from an
// ordinary sign-in is refused: it must not be enough to take over the account.
async function resetPassword({ token, password }, ip) {
  const expired = () => httpError(401, 'This link has expired or was already used. Ask for a new one.')
  const { data, error } = await createAuthClient(ip).auth.getUser(token)
  if (error || !data?.user || !fromEmailLink(token)) throw expired()
  const { id } = data.user

  const { error: setErr } = await supabase.auth.admin.updateUserById(id, { password })
  if (setErr) {
    if (setErr.status === 422) throw httpError(422, setErr.message)
    throw httpError(502, 'Could not change the password. Please try again.')
  }

  // End the link's session (so it can't be used twice) and every other one.
  // Supabase normally does this itself on a password change, and then reports
  // that there is no session left.
  const { error: outErr } = await supabase.auth.admin.signOut(token, 'global')
  if (outErr && outErr.name !== 'AuthSessionMissingError') console.error('[auth] sign out after reset', outErr.message)
  const { data: profile } = await supabase.from('profiles').select('token_version').eq('id', id).maybeSingle()
  if (profile) {
    const { error: verErr } = await supabase.from('profiles').update({ token_version: (profile.token_version ?? 0) + 1 }).eq('id', id)
    if (verErr) throw dbError(verErr)
  }
  return { changed: true }
}

async function login({ email, password }, ip) {
  const { data, error } = await createAuthClient(ip).auth.signInWithPassword({
    email: String(email).trim().toLowerCase(),
    password,
  })
  // Supabase only says this after checking the password, so it doesn't
  // reveal anything to someone guessing.
  if (error?.code === 'email_not_confirmed') {
    throw httpError(403, 'Please confirm your email first. Open the link we sent to your GUC inbox.')
  }
  if (error || !data?.user) throw httpError(401, 'Invalid email or password')
  const { profile, user } = await getUser(data.user.id)
  return session(profile, user)
}

async function updateMe(userId, body) {
  const row = fromProfileUpdates(body)
  if (Object.keys(row).length) {
    row.updated_at = new Date().toISOString()
    // Remember the photo being replaced or removed, so its file can be deleted
    const before = row.avatar_url !== undefined
      ? (await supabase.from('profiles').select('avatar_url').eq('id', userId).maybeSingle()).data
      : null
    const { error } = await supabase.from('profiles').update(row).eq('id', userId)
    if (error) throw dbError(error)
    if (before && before.avatar_url !== row.avatar_url) await removePicture(`avatars/${userId}`, before.avatar_url)
  }
  return (await getUser(userId)).user
}

// Removes a student's account and everything stored about them. The password is
// asked for again, so an unlocked phone or a stolen token isn't enough.
async function deleteAccount(userId, password, ip) {
  const { profile, user } = await getUser(userId)
  // A club admin account runs a club: removing it would leave the club with no one
  if (profile.role !== 'student' || user.managedClubId) {
    throw httpError(403, 'Club admin accounts can’t be deleted in the app. Contact Clubify.')
  }

  const { data: found, error: findErr } = await supabase.auth.admin.getUserById(userId)
  if (findErr || !found?.user) throw httpError(404, 'User not found')
  const { error } = await createAuthClient(ip).auth.signInWithPassword({ email: found.user.email, password })
  if (error?.status === 429) throw httpError(429, 'Too many attempts. Please wait a few minutes and try again.')
  // Not 401: that would tell the app its sign-in ran out
  if (error) throw httpError(403, 'That password isn’t right.')

  // Files aren't removed with the rows, so they go first
  await removeAllPictures(`avatars/${userId}`)
  // Every table that refers to the profile cascades from here
  const { error: delErr } = await supabase.auth.admin.deleteUser(userId)
  if (delErr) {
    console.error('[auth] delete account', delErr.message)
    throw httpError(502, 'Could not delete the account. Please try again.')
  }
  return { deleted: true }
}

module.exports = { register, resendVerification, forgotPassword, resetPassword, login, getUser, updateMe, deleteAccount }

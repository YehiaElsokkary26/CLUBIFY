const supabase = require('../config/supabase')
const { createAuthClient } = require('../config/supabase')
const { signAccessToken } = require('../utils/jwt')
const { toUser, fromProfileUpdates } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')
const { removePicture } = require('./pictures.service')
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
async function register({ name, email, password, studentId, faculty, year }) {
  email = String(email).trim().toLowerCase()
  if (!GUC_EMAIL_RE.test(email)) throw httpError(400, 'Only GUC email addresses are allowed')

  const { data, error } = await createAuthClient().auth.signUp({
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
async function resendVerification({ email }) {
  email = String(email).trim().toLowerCase()
  const { error } = await createAuthClient().auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: verifyRedirect() },
  })
  if (error?.status === 429) throw httpError(429, 'Too many emails sent. Please wait a few minutes and try again.')
  if (error) console.error('[auth] resend', error.message)
  return { sent: true }
}

async function login({ email, password }) {
  const { data, error } = await createAuthClient().auth.signInWithPassword({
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

module.exports = { register, resendVerification, login, getUser, updateMe }

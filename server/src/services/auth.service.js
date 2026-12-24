const supabase = require('../config/supabase')
const { createAuthClient } = require('../config/supabase')
const { signAccessToken } = require('../utils/jwt')
const { toUser, fromProfileUpdates } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')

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

async function register({ name, email, password, studentId, faculty, year }) {
  email = String(email).trim().toLowerCase()
  if (!GUC_EMAIL_RE.test(email)) throw httpError(400, 'Only GUC email addresses are allowed')

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  })
  if (error) {
    if (/already|registered|exists/i.test(error.message)) throw httpError(409, 'An account with this email already exists')
    console.error('[auth] createUser', error.message)
    throw httpError(400, 'Could not create the account')
  }

  // The on_auth_user_created trigger made the profile; add the optional details.
  const extra = {}
  if (studentId) extra.guc_id = studentId
  if (faculty) extra.faculty = faculty
  if (year) extra.year = Number(year)
  if (Object.keys(extra).length) {
    const { error: upErr } = await supabase.from('profiles').update(extra).eq('id', data.user.id)
    if (upErr) throw dbError(upErr)
  }

  const { profile, user } = await getUser(data.user.id)
  return session(profile, user)
}

async function login({ email, password }) {
  const { data, error } = await createAuthClient().auth.signInWithPassword({
    email: String(email).trim().toLowerCase(),
    password,
  })
  if (error || !data?.user) throw httpError(401, 'Invalid email or password')
  const { profile, user } = await getUser(data.user.id)
  return session(profile, user)
}

async function updateMe(userId, body) {
  const row = fromProfileUpdates(body)
  if (Object.keys(row).length) {
    row.updated_at = new Date().toISOString()
    const { error } = await supabase.from('profiles').update(row).eq('id', userId)
    if (error) throw dbError(error)
  }
  return (await getUser(userId)).user
}

module.exports = { register, login, getUser, updateMe }

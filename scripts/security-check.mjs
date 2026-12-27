// Tries known attacks against the LOCAL Supabase the way an outsider would:
// signed out with the public anon key, or signed in as a demo user with
// their own Supabase session. Each check prints BLOCKED (good) or ALLOWED.
// Anything a check changes is undone afterwards with the service-role key.
//
// Local only: refuses to run unless SUPABASE_URL is localhost.
//
// Usage:
//   DEMO_PASSWORD=... node scripts/security-check.mjs
//
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY default to
// the local stack's public demo values (see supabase/local/README.md).

import { createClient } from '@supabase/supabase-js'

const URL = process.env.SUPABASE_URL || 'http://localhost:54321'
const LOCAL_ANON =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
const LOCAL_SERVICE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'
const ANON_KEY = process.env.SUPABASE_ANON_KEY || LOCAL_ANON
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || LOCAL_SERVICE
const PASSWORD = process.env.DEMO_PASSWORD

const host = new globalThis.URL(URL).hostname
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  console.error(`Refusing to run against ${URL}: this script is for the local Supabase only.`)
  process.exit(2)
}
if (!PASSWORD) {
  console.error('Set DEMO_PASSWORD to the local demo accounts\' password.')
  process.exit(2)
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(URL, SERVICE_KEY, opts)
const anon = createClient(URL, ANON_KEY, opts)

async function signIn(email) {
  const client = createClient(URL, ANON_KEY, opts)
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD })
  if (error) throw new Error(`Could not sign in as ${email}: ${error.message}`)
  return { client, id: data.user.id }
}

const results = []
async function check(name, attack) {
  try {
    const allowed = await attack()
    results.push([name, allowed ? 'ALLOWED' : 'BLOCKED'])
  } catch (e) {
    results.push([name, `ERROR: ${e.message}`])
  }
}

const student = await signIn('youssef.mahmoud@guc.edu.eg')
const ieeeAdmin = await signIn('ieee.admin@guc.edu.eg')
const { data: ieee } = await admin.from('clubs').select('id, description').eq('slug', 'ieee').single()
const { data: mun } = await admin.from('clubs').select('id').eq('slug', 'mun').single()

// #1 A student makes themselves super admin.
await check('#1  student sets own role to super_admin', async () => {
  await student.client.from('profiles').update({ role: 'super_admin' }).eq('id', student.id)
  const { data } = await admin.from('profiles').select('role').eq('id', student.id).single()
  const allowed = data.role === 'super_admin'
  await admin.from('profiles').update({ role: 'student' }).eq('id', student.id)
  return allowed
})

// #1 A student clears their own warnings.
await check('#1  student edits own warnings', async () => {
  await admin.from('profiles').update({ warnings: [{ reason: 'test' }] }).eq('id', student.id)
  await student.client.from('profiles').update({ warnings: [] }).eq('id', student.id)
  const { data } = await admin.from('profiles').select('warnings').eq('id', student.id).single()
  const allowed = Array.isArray(data.warnings) && data.warnings.length === 0
  await admin.from('profiles').update({ warnings: [] }).eq('id', student.id)
  return allowed
})

// #2 Profiles readable while signed out.
await check('#2  signed-out read of profiles', async () => {
  const { data } = await anon.from('profiles').select('email')
  return (data || []).length > 0
})

// #2 A student reads other people's profiles.
await check('#2  student reads other users\' profiles', async () => {
  const { data } = await student.client.from('profiles').select('id, email').neq('id', student.id)
  return (data || []).length > 0
})

// #4 A student submits an application that is already accepted.
await check('#4  student inserts an accepted application', async () => {
  const { data } = await student.client
    .from('applications')
    .insert({ club_id: mun.id, entity_id: mun.id, user_id: student.id, status: 'accepted' })
    .select('id')
  const allowed = (data || []).length > 0
  if (allowed) await admin.from('applications').delete().eq('id', data[0].id)
  return allowed
})

// #5 A club admin lists a student on the leadership board, which made the
// student an admin of that club.
await check('#5  staff listing makes a student a club admin', async () => {
  const { data: staff } = await ieeeAdmin.client
    .from('club_staff')
    .insert({ club_id: ieee.id, user_id: student.id, name: 'Test', role: 'Member' })
    .select('id')
  await student.client.from('clubs').update({ description: 'changed by student' }).eq('id', ieee.id)
  const { data } = await admin.from('clubs').select('description').eq('id', ieee.id).single()
  const allowed = data.description === 'changed by student'
  await admin.from('clubs').update({ description: ieee.description }).eq('id', ieee.id)
  if (staff?.[0]) await admin.from('club_staff').delete().eq('id', staff[0].id)
  else await admin.from('club_staff').delete().eq('club_id', ieee.id).eq('user_id', student.id)
  return allowed
})

// #11 A student resets their own token_version to revive revoked sessions.
await check('#11 student edits own token_version', async () => {
  const { data: before } = await admin.from('profiles').select('token_version').eq('id', student.id).single()
  await student.client.from('profiles').update({ token_version: before.token_version + 100 }).eq('id', student.id)
  const { data } = await admin.from('profiles').select('token_version').eq('id', student.id).single()
  await admin.from('profiles').update({ token_version: before.token_version }).eq('id', student.id)
  return data.token_version !== before.token_version
})

// #3 Accounts must use a GUC email and confirm it. These go straight to
// Supabase Auth with the public key, skipping the API's own checks.
async function removeUser(email) {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const u = data?.users?.find((x) => x.email === email)
  if (u) await admin.auth.admin.deleteUser(u.id)
}

await check('#3  sign-up with a non-GUC email through Supabase Auth', async () => {
  const email = 'security-check@example.com'
  const { error } = await anon.auth.signUp({ email, password: 'Check-pass-123' })
  await removeUser(email)
  return !error
})

await check('#3  sign-in before confirming the email', async () => {
  const email = 'security.check@guc.edu.eg'
  const signup = createClient(URL, ANON_KEY, { auth: { persistSession: false } })
  await signup.auth.signUp({ email, password: 'Check-pass-123' })
  const { data } = await signup.auth.signInWithPassword({ email, password: 'Check-pass-123' })
  await removeUser(email)
  return Boolean(data?.session)
})

// #13 A club admin overwrites counters.
await check('#13 club admin overwrites follower_count', async () => {
  const { data: before } = await admin.from('clubs').select('follower_count').eq('id', ieee.id).single()
  await ieeeAdmin.client.from('clubs').update({ follower_count: 99999 }).eq('id', ieee.id)
  const { data } = await admin.from('clubs').select('follower_count').eq('id', ieee.id).single()
  await admin.from('clubs').update({ follower_count: before.follower_count }).eq('id', ieee.id)
  return data.follower_count === 99999
})

await check('#13 club admin creates an event with a fake RSVP count', async () => {
  const { data } = await ieeeAdmin.client
    .from('events')
    .insert({ club_id: ieee.id, title: 'Check', date: '2027-01-01', rsvp_count: 500 })
    .select('id')
  if (data?.[0]) await admin.from('events').delete().eq('id', data[0].id)
  return (data || []).length > 0
})

// Fixtures for #7 and #8, made with the service role and removed at the end.
const { data: other } = await admin.from('profiles').select('id').eq('email', 'sara.ahmed@guc.edu.eg').single()
await admin.from('club_follows').upsert({ club_id: ieee.id, user_id: other.id }, { onConflict: 'club_id,user_id' })
const { data: slot } = await admin
  .from('interview_slots')
  .insert({ club_id: ieee.id, datetime: '2027-01-10T10:00:00Z', is_booked: true, booked_by: other.id })
  .select('id').single()
const { data: post } = await admin
  .from('announcements')
  .insert({ club_id: ieee.id, club_name: 'IEEE', title: 'Members only check', body: 'x', audience: 'members' })
  .select('id').single()
const { data: letter } = await admin
  .from('newsletters')
  .insert({ club_id: ieee.id, title: 'Members only check', body: 'x', is_members_only: true })
  .select('id').single()

// #7 Who follows or booked what is private.
await check('#7  signed-out read of club follows', async () => {
  const { data } = await anon.from('club_follows').select('user_id')
  return (data || []).length > 0
})

await check('#7  student reads other users\' follows', async () => {
  const { data } = await student.client.from('club_follows').select('user_id').neq('user_id', student.id)
  return (data || []).length > 0
})

await check('#7  student sees who booked an interview slot', async () => {
  const { data } = await student.client.from('interview_slots').select('booked_by').eq('id', slot.id)
  return (data || []).some((s) => s.booked_by)
})

// #8 Members-only content.
await check('#8  non-member reads a members-only announcement', async () => {
  const { data } = await student.client.from('announcements').select('id').eq('id', post.id)
  return (data || []).length > 0
})

await check('#8  signed-out read of a members-only newsletter', async () => {
  const { data } = await anon.from('newsletters').select('id').eq('id', letter.id)
  return (data || []).length > 0
})

// #10 Anonymous feedback while signed out.
await check('#10 signed-out user posts anonymous feedback', async () => {
  const { error } = await anon.from('anonymous_feedback').insert({ club_id: ieee.id, text: 'check' })
  if (!error) await admin.from('anonymous_feedback').delete().eq('text', 'check')
  return !error
})

// Uploaded pictures go through the app's server, which checks who is asking.
// Nobody may write to or list the storage bucket with their own Supabase session.
const pictures = (client) => client.storage.from('pictures')
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpMIQAAAABJRU5ErkJggg==',
  'base64'
)
const picture = `clubs/${ieee.id}/security-check.png`
await pictures(admin).upload(picture, png, { contentType: 'image/png', upsert: true })

await check('pictures: signed-out user uploads a file', async () => {
  const { error } = await pictures(anon).upload(`clubs/${ieee.id}/anon.png`, png, { contentType: 'image/png' })
  return !error
})

await check('pictures: student uploads straight to storage', async () => {
  const { error } = await pictures(student.client).upload(`clubs/${ieee.id}/student.png`, png, { contentType: 'image/png' })
  return !error
})

await check('pictures: student deletes a club\'s picture', async () => {
  await pictures(student.client).remove([picture])
  const { data } = await pictures(admin).download(picture)
  return !data
})

await check('pictures: signed-out user lists the files', async () => {
  const { data } = await pictures(anon).list(`clubs/${ieee.id}`)
  return (data || []).length > 0
})

// Files on posts: private, and reached only through links the server hands out
const fileBytes = Buffer.from('%PDF-1.4 security check')
const { data: filePost } = await admin.from('announcements')
  .insert({ club_id: ieee.id, title: 'Security check', body: 'files', audience: 'members' }).select('id').single()
const filePath = `${ieee.id}/${filePost.id}/check.pdf`
await admin.storage.from('post-files').upload(filePath, fileBytes, { contentType: 'application/pdf', upsert: true })
await admin.from('post_files').insert({ post_id: filePost.id, name: 'check.pdf', mime_type: 'application/pdf', size: fileBytes.length, path: filePath })

await check('post files: signed-out user downloads one', async () => {
  const { data } = await anon.storage.from('post-files').download(filePath)
  return !!data
})

await check('post files: student downloads one straight from storage', async () => {
  const { data } = await student.client.storage.from('post-files').download(filePath)
  return !!data
})

await check('post files: student reads the list of files', async () => {
  const { data } = await student.client.from('post_files').select('path')
  return (data || []).length > 0
})

await check('post files: club admin points a record at any stored file', async () => {
  const { error } = await ieeeAdmin.client.from('post_files')
    .insert({ post_id: filePost.id, name: 'x', mime_type: 'application/pdf', size: 1, path: `${mun.id}/x.pdf` })
  return !error
})

await admin.storage.from('post-files').remove([filePath])
await admin.from('announcements').delete().eq('id', filePost.id)

// Making someone a club admin is for the database owner only
for (const [who, client] of [['signed-out user', anon], ['student', student.client]]) {
  await check(`${who} makes themselves a club admin`, async () => {
    const { error } = await client.schema('admin_tools').rpc('add_club_admin', { p_email: 'youssef.mahmoud@guc.edu.eg', p_club: 'ieee' })
    return !error
  })
}

// Normal use that the fixes must not break. These print WORKS (good).
const normal = []
async function works(name, action) {
  try {
    normal.push([name, (await action()) ? 'WORKS' : 'BROKEN'])
  } catch (e) {
    normal.push([name, `ERROR: ${e.message}`])
  }
}

await works('student reads own profile', async () => {
  const { data } = await student.client.from('profiles').select('id').eq('id', student.id)
  return (data || []).length === 1
})

await works('student edits own name and bio', async () => {
  const { data: before } = await admin.from('profiles').select('name, bio').eq('id', student.id).single()
  await student.client.from('profiles').update({ name: 'Check Name', bio: 'check' }).eq('id', student.id)
  const { data } = await admin.from('profiles').select('name, bio').eq('id', student.id).single()
  await admin.from('profiles').update(before).eq('id', student.id)
  return data.name === 'Check Name' && data.bio === 'check'
})

await works('student submits a pending application', async () => {
  await admin.from('applications').delete().eq('user_id', student.id).eq('club_id', mun.id)
  const { data } = await student.client
    .from('applications')
    .insert({ club_id: mun.id, entity_id: mun.id, user_id: student.id })
    .select('id')
  if (data?.[0]) await admin.from('applications').delete().eq('id', data[0].id)
  return (data || []).length === 1
})

await works('club admin edits own club', async () => {
  await ieeeAdmin.client.from('clubs').update({ description: 'changed by admin' }).eq('id', ieee.id)
  const { data } = await admin.from('clubs').select('description').eq('id', ieee.id).single()
  await admin.from('clubs').update({ description: ieee.description }).eq('id', ieee.id)
  return data.description === 'changed by admin'
})

await works('club admin creates an event', async () => {
  const { data } = await ieeeAdmin.client
    .from('events')
    .insert({ club_id: ieee.id, title: 'Check', date: '2027-01-01' })
    .select('id')
  if (data?.[0]) await admin.from('events').delete().eq('id', data[0].id)
  return (data || []).length === 1
})

await works('club admin reads own club\'s followers', async () => {
  const { data } = await ieeeAdmin.client.from('club_follows').select('user_id').eq('club_id', ieee.id)
  return (data || []).some((f) => f.user_id === other.id)
})

await works('student follows a club and the count updates', async () => {
  await admin.from('club_follows').delete().eq('club_id', mun.id).eq('user_id', student.id)
  const { data: before } = await admin.from('clubs').select('follower_count').eq('id', mun.id).single()
  const { error } = await student.client.from('club_follows').insert({ club_id: mun.id, user_id: student.id })
  const { data: after } = await admin.from('clubs').select('follower_count').eq('id', mun.id).single()
  return !error && after.follower_count === before.follower_count + 1
})

await works('student reads own follows', async () => {
  const { data } = await student.client.from('club_follows').select('club_id').eq('user_id', student.id)
  return (data || []).length > 0
})

await works('signed-out user reads public posts', async () => {
  const { data } = await anon.from('announcements').select('id').eq('audience', 'all').limit(1)
  return (data || []).length === 1
})

await works('club admin reads own members-only post', async () => {
  const { data } = await ieeeAdmin.client.from('announcements').select('id').eq('id', post.id)
  return (data || []).length === 1
})

await works('signed-in student posts anonymous feedback', async () => {
  const { error } = await student.client.from('anonymous_feedback').insert({ club_id: ieee.id, text: 'check-ok' })
  await admin.from('anonymous_feedback').delete().eq('text', 'check-ok')
  return !error
})

await works('anyone with a picture\'s link can view it', async () => {
  const res = await fetch(pictures(anon).getPublicUrl(picture).data.publicUrl)
  return res.ok
})

// ── University events (no club): signed-in only, added through the server ──
const { data: campus } = await admin.from('events')
  .insert({ title: 'security-check campus', date: '2030-01-01', type: 'Bazaar' }).select('id').single()

await check('signed-out user reads university events', async () => {
  const { data } = await anon.from('events').select('id').is('club_id', null)
  return (data || []).length > 0
})

await check('student adds a university event directly', async () => {
  await student.client.from('events').insert({ title: 'security-check direct', date: '2030-01-01', type: 'Bazaar' })
  const { data } = await admin.from('events').select('id').eq('title', 'security-check direct')
  return (data || []).length > 0
})

await check('student makes themselves an event editor', async () => {
  await student.client.from('event_editors').insert({ user_id: student.id })
  const { data } = await admin.from('event_editors').select('user_id').eq('user_id', student.id)
  return (data || []).length > 0
})

await works('signed-in student reads university events', async () => {
  const { data } = await student.client.from('events').select('id').eq('id', campus.id)
  return (data || []).length === 1
})

await admin.from('events').delete().is('club_id', null).like('title', 'security-check%')

// Remove the fixtures
await pictures(admin).remove([picture, `clubs/${ieee.id}/anon.png`, `clubs/${ieee.id}/student.png`])
await admin.from('club_follows').delete().eq('club_id', ieee.id).eq('user_id', other.id)
await admin.from('interview_slots').delete().eq('id', slot.id)
await admin.from('announcements').delete().eq('id', post.id)
await admin.from('newsletters').delete().eq('id', letter.id)

const all = [...results, ...normal]
const width = Math.max(...all.map(([n]) => n.length))
console.log('Attacks (should be BLOCKED)')
for (const [name, result] of results) console.log(`  ${name.padEnd(width)}  ${result}`)
console.log('Normal use (should WORK)')
for (const [name, result] of normal) console.log(`  ${name.padEnd(width)}  ${result}`)
const failed = results.some(([, r]) => r !== 'BLOCKED') || normal.some(([, r]) => r !== 'WORKS')
process.exit(failed ? 1 : 0)

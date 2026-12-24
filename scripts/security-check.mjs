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

const all = [...results, ...normal]
const width = Math.max(...all.map(([n]) => n.length))
console.log('Attacks (should be BLOCKED)')
for (const [name, result] of results) console.log(`  ${name.padEnd(width)}  ${result}`)
console.log('Normal use (should WORK)')
for (const [name, result] of normal) console.log(`  ${name.padEnd(width)}  ${result}`)
const failed = results.some(([, r]) => r !== 'BLOCKED') || normal.some(([, r]) => r !== 'WORKS')
process.exit(failed ? 1 : 0)

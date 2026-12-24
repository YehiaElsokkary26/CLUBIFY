#!/usr/bin/env node
/**
 * Creates the demo accounts in the LOCAL Supabase through the Auth admin API:
 * one student and one officer per club (plus Sara for INSIDER). It also fills
 * in their profiles, makes each officer an admin of their club, and adds the
 * student's follows.
 *
 * Accounts are never stored in the seed file or any table, and the password
 * is never in the repo: you choose it.
 *
 *   DEMO_PASSWORD=... node --experimental-strip-types scripts/create-demo-accounts.mjs
 *
 * Refuses to run unless SUPABASE_URL is localhost. Safe to re-run: an
 * existing account keeps its id and gets the new password.
 */
import { createClient } from '@supabase/supabase-js'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { uuidFor } from './seed-ids.mjs'

const URL = process.env.SUPABASE_URL || 'http://localhost:54321'
// Public service-role key of the local stack (supabase/local/README.md)
const LOCAL_SERVICE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || LOCAL_SERVICE
const PASSWORD = process.env.DEMO_PASSWORD

const host = new globalThis.URL(URL).hostname
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  console.error(`Refusing to run against ${URL}: demo accounts are for the local Supabase only.`)
  process.exit(2)
}
if (!PASSWORD || PASSWORD.length < 8) {
  console.error('Set DEMO_PASSWORD (8+ characters) to the password you want for the demo accounts.')
  process.exit(2)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { clubs } = await import(join(root, 'src/data/clubs.ts'))

const student = {
  email: 'youssef.mahmoud@guc.edu.eg',
  name: 'Youssef Mahmoud',
  role: 'student',
  guc_id: '49-12345',
  faculty: 'Media Engineering & Technology',
  year: 3,
  bio: 'CS student passionate about tech, media, and making a difference.',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=youssef&backgroundColor=b6e3f4',
  follows: ['guc-ieee', 'guc-mun'],
}
const admins = clubs.map((c) => ({
  email: `${c.slug}.admin@guc.edu.eg`,
  name: `${c.name} Admin`,
  role: 'club_admin',
  faculty: 'GUC',
  year: 4,
  bio: `Club officer at ${c.name}.`,
  avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(c.slug)}-admin`,
  club: c.id,
}))
admins.push({
  email: 'sara.ahmed@guc.edu.eg',
  name: 'Sara Ahmed',
  role: 'club_admin',
  guc_id: '49-67890',
  faculty: 'Management Technology',
  year: 4,
  bio: 'Club officer at GUC INSIDER. Passionate about student journalism and campus storytelling.',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sara&backgroundColor=ffdfbf',
  club: 'guc-insider',
})

const db = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

async function must(promise, what) {
  const { error } = await promise
  if (error) throw new Error(`${what}: ${error.message}`)
}

let created = 0
let updated = 0
for (const u of [student, ...admins]) {
  const id = uuidFor('user', u.email)
  const { error } = await db.auth.admin.createUser({
    id,
    email: u.email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { name: u.name },
  })
  if (error) {
    if (!/already|registered|exists/i.test(error.message)) throw new Error(`${u.email}: ${error.message}`)
    await must(db.auth.admin.updateUserById(id, { password: PASSWORD }), `${u.email} password`)
    updated++
  } else {
    created++
  }

  // The on_auth_user_created trigger made the profile; fill in the details.
  await must(
    db.from('profiles').update({
      name: u.name, role: u.role, guc_id: u.guc_id ?? null, faculty: u.faculty,
      year: u.year, bio: u.bio, avatar_url: u.avatar,
    }).eq('id', id),
    `${u.email} profile`,
  )
  if (u.club) {
    await must(
      db.from('club_admins').upsert({ club_id: uuidFor('club', u.club), user_id: id }, { onConflict: 'club_id,user_id', ignoreDuplicates: true }),
      `${u.email} club admin`,
    )
  }
  for (const f of u.follows ?? []) {
    await must(
      db.from('club_follows').upsert({ club_id: uuidFor('club', f), user_id: id }, { onConflict: 'club_id,user_id', ignoreDuplicates: true }),
      `${u.email} follow`,
    )
  }
}
console.log(`Demo accounts ready: ${created} created, ${updated} updated (${created + updated} total).`)

const { notifyClubAudience } = require('./notifications.service')
const supabase = require('../config/supabase')
const { toClub, toEvent, toSlot, fromClubUpdates, fromEventUpdates } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')
const { removePicture } = require('./pictures.service')

function groupBy(rows, key) {
  const map = new Map()
  for (const r of rows || []) {
    if (!map.has(r[key])) map.set(r[key], [])
    map.get(r[key]).push(r)
  }
  return map
}

// Every club with its committees, events and leadership board, in app shape.
async function listClubs() {
  const [clubs, committees, events, staff] = await Promise.all([
    supabase.from('clubs').select('*').order('name'),
    supabase.from('committees').select('*').order('created_at'),
    supabase.from('events').select('*').order('date'),
    supabase.from('club_staff').select('*').order('display_order'),
  ])
  for (const r of [clubs, committees, events, staff]) if (r.error) throw dbError(r.error)

  const byClub = {
    committees: groupBy(committees.data, 'club_id'),
    events: groupBy(events.data, 'club_id'),
    staff: groupBy(staff.data, 'club_id'),
  }
  return clubs.data.map((c) =>
    toClub(c, {
      committees: byClub.committees.get(c.id) || [],
      events: byClub.events.get(c.id) || [],
      staff: byClub.staff.get(c.id) || [],
    })
  )
}

async function getClub(idOrSlug) {
  const clubs = await listClubs()
  const club = clubs.find((c) => c.id === idOrSlug || c.slug === idOrSlug)
  if (!club) throw httpError(404, 'Club not found')
  return club
}

async function updateClub(id, body) {
  const row = fromClubUpdates(body)
  if (!Object.keys(row).length) throw httpError(400, 'Nothing to update')
  row.updated_at = new Date().toISOString()
  // Remember the pictures being replaced, so their files can be deleted
  const changesPictures = row.logo !== undefined || row.cover_image !== undefined
  const before = changesPictures
    ? (await supabase.from('clubs').select('logo, cover_image').eq('id', id).maybeSingle()).data
    : null
  const { data, error } = await supabase.from('clubs').update(row).eq('id', id).select('logo, cover_image').maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Club not found')
  for (const old of before ? [before.logo, before.cover_image] : []) {
    if (old !== data.logo && old !== data.cover_image) await removePicture(`clubs/${id}`, old)
  }
  return getClub(id)
}

// ── Events ─────────────────────────────────────────────────────────────────

async function addEvent(clubId, body) {
  const row = { ...fromEventUpdates(body), club_id: clubId }
  if (body.id) row.id = body.id
  const { data, error } = await supabase.from('events').insert(row).select().single()
  if (error) throw dbError(error, 'An event with this id already exists')
  // Nothing to announce for an event that has already happened
  if (data.date >= new Date().toISOString().slice(0, 10)) {
    const when = new Date(`${data.date}T00:00:00Z`)
      .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    void notifyClubAudience({
      clubId,
      membersOnly: data.is_members_only === true,
      type: 'event',
      title: (club) => `New event from ${club}`,
      body: [data.title, when, data.time, data.location].filter(Boolean).join(' · '),
    })
  }
  return toEvent(data)
}

async function updateEvent(clubId, eventId, body) {
  const row = fromEventUpdates(body)
  if (!Object.keys(row).length) throw httpError(400, 'Nothing to update')
  row.updated_at = new Date().toISOString()
  const { data, error } = await supabase
    .from('events').update(row).eq('id', eventId).eq('club_id', clubId).select().maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Event not found')
  return toEvent(data)
}

async function deleteEvent(clubId, eventId) {
  const { data, error } = await supabase
    .from('events').delete().eq('id', eventId).eq('club_id', clubId).select('id')
  if (error) throw dbError(error)
  if (!data.length) throw httpError(404, 'Event not found')
  return { deleted: true, id: eventId }
}

// ── Interview slots ────────────────────────────────────────────────────────

async function listSlots(clubId) {
  const { data, error } = await supabase
    .from('interview_slots').select('*').eq('club_id', clubId).order('datetime')
  if (error) throw dbError(error)
  return data
}

async function addSlot(clubId, { id, datetime, committeeId }) {
  if (committeeId) {
    const { data: cm } = await supabase
      .from('committees').select('id').eq('id', committeeId).eq('club_id', clubId).maybeSingle()
    if (!cm) throw httpError(400, 'Committee does not belong to this club')
  }
  const row = { club_id: clubId, datetime, committee_id: committeeId || null }
  if (id) row.id = id
  const { data, error } = await supabase.from('interview_slots').insert(row).select().single()
  if (error) throw dbError(error, 'A slot with this id already exists')
  return toSlot(data)
}

async function deleteSlot(clubId, slotId) {
  const { data: slot, error } = await supabase
    .from('interview_slots').select('id, is_booked').eq('id', slotId).eq('club_id', clubId).maybeSingle()
  if (error) throw dbError(error)
  if (!slot) throw httpError(404, 'Slot not found')
  if (slot.is_booked) throw httpError(409, 'SLOT_BOOKED')
  const { error: delErr } = await supabase.from('interview_slots').delete().eq('id', slotId)
  if (delErr) throw dbError(delErr)
  return { deleted: true, id: slotId }
}

// ── Following ──────────────────────────────────────────────────────────────

async function follow(clubId, userId) {
  const { error } = await supabase
    .from('club_follows')
    .upsert({ club_id: clubId, user_id: userId }, { onConflict: 'club_id,user_id', ignoreDuplicates: true })
  if (error) throw dbError(error)
  return { following: true, clubId }
}

async function unfollow(clubId, userId) {
  const { error } = await supabase.from('club_follows').delete().eq('club_id', clubId).eq('user_id', userId)
  if (error) throw dbError(error)
  return { following: false, clubId }
}

module.exports = {
  listClubs, getClub, updateClub,
  addEvent, updateEvent, deleteEvent,
  listSlots, addSlot, deleteSlot,
  follow, unfollow,
}

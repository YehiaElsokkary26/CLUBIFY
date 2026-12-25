const supabase = require('../config/supabase')
const { toApplication, toSlot } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')

const APP_SELECT = '*, profiles!applications_user_id_fkey(name, email), committees(name)'
const STATUSES = ['pending', 'interview_scheduled', 'accepted', 'rejected', 'waitlisted']

// Applications in app shape, each with the id of the slot it booked (if any).
async function withSlots(rows) {
  if (!rows.length) return []
  const { data: slots, error } = await supabase
    .from('interview_slots').select('id, application_id').in('application_id', rows.map((r) => r.id))
  if (error) throw dbError(error)
  const slotByApp = new Map((slots || []).map((s) => [s.application_id, s.id]))
  return rows.map((r) => toApplication(r, slotByApp.get(r.id)))
}

async function listForStudent(userId) {
  const { data, error } = await supabase
    .from('applications').select(APP_SELECT).eq('user_id', userId).order('created_at', { ascending: false })
  if (error) throw dbError(error)
  return withSlots(data)
}

async function listForClubs(clubIds) {
  if (!clubIds.length) return []
  const { data, error } = await supabase
    .from('applications').select(APP_SELECT).in('club_id', clubIds).order('created_at', { ascending: false })
  if (error) throw dbError(error)
  return withSlots(data)
}

async function getOne(id) {
  const { data, error } = await supabase.from('applications').select(APP_SELECT).eq('id', id).maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Application not found')
  return (await withSlots([data]))[0]
}

async function apply(userId, clubId, { id, committeeId }) {
  const { data: club, error: clubErr } = await supabase
    .from('clubs').select('id, name, is_recruiting').eq('id', clubId).maybeSingle()
  if (clubErr) throw dbError(clubErr)
  if (!club) throw httpError(404, 'Club not found')
  if (!club.is_recruiting) throw httpError(409, 'RECRUITMENT_CLOSED')

  // Clubs with committees take applications to one of them; a club with none
  // takes applications to the club itself
  const { data: committees, error: cmErr } = await supabase
    .from('committees').select('id, name').eq('club_id', clubId)
  if (cmErr) throw dbError(cmErr)
  const committee = committeeId ? committees.find((c) => c.id === committeeId) : null
  if (committeeId && !committee) throw httpError(400, 'Committee does not belong to this club')
  if (!committee && committees.length) throw httpError(400, 'Choose a committee')

  const row = {
    user_id: userId,
    club_id: clubId,
    committee_id: committee?.id ?? null,
    entity_type: committee ? 'committee' : 'club',
    entity_id: committee?.id ?? clubId,
    status: 'pending',
  }
  if (id) row.id = id
  const { data, error } = await supabase.from('applications').insert(row).select('id').single()
  if (error) throw dbError(error, 'ALREADY_APPLIED')

  notify(userId, club, 'Application received', `Your application to ${club.name}${committee ? ` (${committee.name})` : ''} was submitted.`)
  return getOne(data.id)
}

async function selectSlot(userId, applicationId, slotId) {
  const { data, error } = await supabase.rpc('book_interview_slot', {
    p_slot_id: slotId,
    p_application_id: applicationId,
    p_user_id: userId,
  })
  if (error) {
    if (/SLOT_TAKEN/.test(error.message)) throw httpError(409, 'SLOT_TAKEN')
    if (/NOT_FOUND/.test(error.message)) throw httpError(404, 'Application not found')
    if (/FORBIDDEN/.test(error.message)) throw httpError(403, 'Not your application')
    throw dbError(error)
  }
  return { application: await getOne(applicationId), slot: toSlot(data) }
}

async function clubIdOf(applicationId) {
  const { data, error } = await supabase.from('applications').select('club_id').eq('id', applicationId).maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Application not found')
  return data.club_id
}

async function updateStatus(applicationId, status, reviewerId) {
  if (!STATUSES.includes(status)) throw httpError(400, 'Invalid status')
  const { data: app, error } = await supabase
    .from('applications')
    .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', applicationId)
    .select('id, user_id, club_id, committee_id, clubs(name)')
    .single()
  if (error) throw dbError(error)

  // Accepted students become club members; the member_count trigger follows.
  if (status === 'accepted') {
    const { error: mErr } = await supabase
      .from('club_members')
      .upsert(
        { club_id: app.club_id, user_id: app.user_id, committee_id: app.committee_id },
        { onConflict: 'club_id,user_id', ignoreDuplicates: true }
      )
    if (mErr) throw dbError(mErr)
  } else {
    await supabase.from('club_members').delete().eq('club_id', app.club_id).eq('user_id', app.user_id)
  }

  const clubName = app.clubs?.name || 'the club'
  if (status === 'accepted') notify(app.user_id, { id: app.club_id, name: clubName }, 'You are in!', `Your application to ${clubName} was accepted.`)
  if (status === 'rejected') notify(app.user_id, { id: app.club_id, name: clubName }, 'Application update', `Your application to ${clubName} was not successful this time.`)

  return getOne(applicationId)
}

// Best effort: a failed notification never fails the request.
function notify(userId, club, title, body) {
  supabase
    .from('notifications')
    .insert({ user_id: userId, club_id: club.id, club_name: club.name, type: 'application_update', title, body })
    .then(({ error }) => { if (error) console.error('[notify]', error.message) })
}

module.exports = { listForStudent, listForClubs, getOne, apply, selectSlot, clubIdOf, updateStatus }

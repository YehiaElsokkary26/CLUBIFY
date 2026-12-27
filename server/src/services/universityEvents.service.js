// University events: rows in `events` that belong to no club. Every change is
// limited to those rows, so an editor can never touch a club's events.
const supabase = require('../config/supabase')
const { toEvent, fromEventUpdates } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')
const { announceTryout } = require('./tryouts.service')

// The database refuses a sign-up date after the event; say so in words
function writeError(error) {
  if (error.message?.includes('events_signup_before_date')) {
    return httpError(400, 'Registration must close on or before the day of the event')
  }
  return dbError(error, 'An event with this id already exists')
}

function toRow(body) {
  const row = fromEventUpdates(body)
  if (body.genre !== undefined) row.genre = body.genre
  if (body.signupDeadline !== undefined) row.signup_deadline = body.signupDeadline || null
  if (body.link !== undefined) row.link = body.link || null
  if (body.sport !== undefined) row.sport = body.sport || null
  if (body.team !== undefined) row.team = body.team || null
  // Only tryouts have a sport or a team
  if (row.type && row.type !== 'Tryout') Object.assign(row, { sport: null, team: null })
  return row
}

async function list() {
  const { data, error } = await supabase.from('events').select('*').is('club_id', null).order('date')
  if (error) throw dbError(error)
  return data.map(toEvent)
}

async function add(body) {
  const row = { ...toRow(body), club_id: null }
  if (row.type === 'Tryout' && !row.sport) row.sport = 'Other'
  if (body.id) row.id = body.id
  const { data, error } = await supabase.from('events').insert(row).select().single()
  if (error) throw writeError(error)
  if (data.type === 'Tryout') await announceTryout(data)
  return toEvent(data)
}

async function update(eventId, body) {
  const row = toRow(body)
  if (!Object.keys(row).length) throw httpError(400, 'Nothing to update')
  row.updated_at = new Date().toISOString()
  const { data, error } = await supabase
    .from('events').update(row).eq('id', eventId).is('club_id', null).select().maybeSingle()
  if (error) throw writeError(error)
  if (!data) throw httpError(404, 'Event not found')
  return toEvent(data)
}

async function remove(eventId) {
  const { data, error } = await supabase
    .from('events').delete().eq('id', eventId).is('club_id', null).select('id')
  if (error) throw dbError(error)
  if (!data.length) throw httpError(404, 'Event not found')
  return { deleted: true, id: eventId }
}

module.exports = { list, add, update, remove }

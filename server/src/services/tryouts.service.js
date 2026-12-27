// Following sports, asking for reminders, and telling followers about a new tryout.
const supabase = require('../config/supabase')
const { httpError, dbError } = require('../utils/httpError')

// The university's calendar day, wherever the server runs
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())

async function listFor(userId) {
  const [follows, reminders] = await Promise.all([
    supabase.from('sport_follows').select('sport').eq('user_id', userId).order('sport'),
    supabase.from('event_reminders').select('event_id').eq('user_id', userId).order('created_at'),
  ])
  if (follows.error) throw dbError(follows.error)
  if (reminders.error) throw dbError(reminders.error)
  return { followedSports: follows.data.map((r) => r.sport), reminders: reminders.data.map((r) => r.event_id) }
}

async function follow(userId, sport) {
  const { error } = await supabase.from('sport_follows').upsert({ user_id: userId, sport })
  if (error) throw dbError(error)
  return { sport, following: true }
}

async function unfollow(userId, sport) {
  const { error } = await supabase.from('sport_follows').delete().eq('user_id', userId).eq('sport', sport)
  if (error) throw dbError(error)
  return { sport, following: false }
}

async function remind(userId, eventId) {
  const { data, error } = await supabase.from('events').select('date').eq('id', eventId).maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Event not found')
  if (data.date < today()) throw httpError(400, 'This event is over')
  const saved = await supabase.from('event_reminders').upsert({ user_id: userId, event_id: eventId })
  if (saved.error) throw dbError(saved.error)
  return { eventId, reminding: true }
}

async function forget(userId, eventId) {
  const { error } = await supabase.from('event_reminders').delete().eq('user_id', userId).eq('event_id', eventId)
  if (error) throw dbError(error)
  return { eventId, reminding: false }
}

// Best effort: a failed alert never fails the editor's save
async function announceTryout(event) {
  if (event.date < today()) return
  try {
    const { data, error } = await supabase.from('sport_follows').select('user_id').eq('sport', event.sport)
    if (error) throw new Error(error.message)
    if (!data.length) return
    const when = new Date(`${event.date}T00:00:00Z`)
      .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    const sent = await supabase.from('notifications').insert(data.map((row) => ({
      user_id: row.user_id,
      type: 'event',
      title: `Tryouts announced: ${event.title}`,
      body: [when, event.time, event.location].filter(Boolean).join(' · '),
    })))
    if (sent.error) throw new Error(sent.error.message)
  } catch (err) {
    console.error('[notify]', err.message)
  }
}

module.exports = { listFor, follow, unfollow, remind, forget, announceTryout }

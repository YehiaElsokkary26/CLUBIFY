const supabase = require('../config/supabase')
const clubsService = require('./clubs.service')
const applicationsService = require('./applications.service')
const authService = require('./auth.service')
const postsService = require('./posts.service')
const universityEvents = require('./universityEvents.service')
const tryouts = require('./tryouts.service')
const { isEventEditor } = require('../middleware/requireEventEditor')
const { toSlot } = require('../utils/mappers')
const { dbError } = require('../utils/httpError')

// Everything the app reads at start-up, in one request: clubs (with
// committees, events, leadership boards), all events, interview slots, and
// the applications this user may see. Guests get the public parts only:
// university events are for signed-in accounts.
async function getBootstrap(reqUser) {
  const [clubs, posts, slotsRes, me] = await Promise.all([
    clubsService.listClubs(),
    postsService.listPosts(),
    supabase.from('interview_slots').select('*').order('datetime'),
    reqUser ? authService.getUser(reqUser.id).catch(() => null) : null,
  ])
  if (slotsRes.error) throw dbError(slotsRes.error)

  let managedClubIds = []
  if (me?.profile.role === 'super_admin') {
    managedClubIds = clubs.map((c) => c.id)
  } else if (me) {
    const { data } = await supabase.from('club_admins').select('club_id').eq('user_id', me.profile.id)
    managedClubIds = (data || []).map((r) => r.club_id)
  }

  let applications = []
  if (me && managedClubIds.length) {
    applications = await applicationsService.listForClubs(managedClubIds)
  } else if (me) {
    applications = await applicationsService.listForStudent(me.profile.id)
  }

  // Who booked a slot is only shown to that student and the club's admins
  const slots = slotsRes.data.map((row) => {
    const slot = toSlot(row)
    const canSeeBooker = me && (row.booked_by === me.profile.id || managedClubIds.includes(row.club_id))
    if (!canSeeBooker) delete slot.bookedByStudentId
    return slot
  })

  const saves = me ? await postsService.listSaves(me.profile.id) : []
  const [campusEvents, canEditEvents] = me
    ? await Promise.all([universityEvents.list(), isEventEditor(me.profile)])
    : [[], false]
  const mine = me ? await tryouts.listFor(me.profile.id) : { followedSports: [], reminders: [] }

  return {
    clubs,
    posts: posts.filter((p) => p.targetAudience === 'All' || managedClubIds.includes(p.clubId) || (me?.user?.joinedClubs || []).includes(p.clubId)),
    saves,
    events: clubs.flatMap((c) => c.events),
    universityEvents: campusEvents,
    canEditEvents,
    ...mine,
    slots,
    applications,
    user: me?.user || null,
  }
}

module.exports = { getBootstrap }

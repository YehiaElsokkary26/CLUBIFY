const supabase = require('../config/supabase')
const { sendError } = require('../utils/response')

// True when the user may add university events: listed in event_editors, or a super admin.
async function isEventEditor(user) {
  if (!user) return false
  if (user.role === 'super_admin') return true
  const { data, error } = await supabase
    .from('event_editors')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) return false
  return !!data
}

// Route guard for /events. Checked on every request, so removing someone works at once.
async function requireEventEditor(req, res, next) {
  if (!(await isEventEditor(req.user))) {
    return sendError(res, 'You cannot add university events', 403)
  }
  next()
}

module.exports = requireEventEditor
module.exports.isEventEditor = isEventEditor

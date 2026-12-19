const supabase = require('../config/supabase')
const { sendError } = require('../utils/response')

// True when the user may manage this club: listed in club_admins, or a super admin.
async function isClubAdmin(user, clubId) {
  if (!user || !clubId) return false
  if (user.role === 'super_admin') return true
  const { data, error } = await supabase
    .from('club_admins')
    .select('club_id')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) return false
  return !!data
}

// Route guard for /clubs/:id/... — the signed-in user must manage club :id.
function requireClubAdmin(param = 'id') {
  return async function (req, res, next) {
    if (!(await isClubAdmin(req.user, req.params[param]))) {
      return sendError(res, 'You do not manage this club', 403)
    }
    next()
  }
}

module.exports = requireClubAdmin
module.exports.isClubAdmin = isClubAdmin

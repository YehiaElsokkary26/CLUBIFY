const { createClient } = require('@supabase/supabase-js')
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = require('./env')

const OPTIONS = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

// Shared service-role client for database reads and writes. It bypasses RLS,
// so every route that uses it must check permissions itself.
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPTIONS)

// A throwaway client for password sign-in. signInWithPassword stores the
// user's session on the client it is called on; doing that on the shared
// client would make later queries run as that user.
//
// Pass the visitor's address: Supabase limits sign-ups and sign-ins by address,
// and would otherwise count every student as this server. It reads the header
// only with a secret key (sb_secret_…) and "IP address forwarding" switched on.
function createAuthClient(ip) {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { ...OPTIONS, global: { headers: ip ? { 'Sb-Forwarded-For': ip } : {} } })
}

module.exports = supabase
module.exports.createAuthClient = createAuthClient

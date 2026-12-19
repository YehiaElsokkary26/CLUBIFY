// An Error that carries the HTTP status the error handler should send.
function httpError(status, message) {
  const err = new Error(message)
  err.statusCode = status
  return err
}

// Turns a Supabase/PostgREST error into an httpError. Unique-key clashes
// become 409; everything else is a 500 with the details kept server-side.
function dbError(error, conflictMessage = 'Already exists') {
  if (!error) return null
  if (error.code === '23505') return httpError(409, conflictMessage)
  if (error.code === '23503') return httpError(400, 'Referenced record does not exist')
  if (error.code === '22P02' || error.code === '23514') return httpError(400, 'Invalid value')
  console.error('[db]', error.code, error.message)
  return httpError(500, 'Database error')
}

module.exports = { httpError, dbError }

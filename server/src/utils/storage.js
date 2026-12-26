const supabase = require('../config/supabase')
const { httpError } = require('./httpError')

/** Deletes every file directly in `folder`. Throws if any can't be removed. */
async function emptyFolder(bucketName, folder) {
  const bucket = supabase.storage.from(bucketName)
  for (;;) {
    const { data, error } = await bucket.list(folder, { limit: 100 })
    if (error) throw httpError(502, `Could not delete the files: ${error.message}`)
    if (!data.length) return
    const { data: removed, error: removeErr } = await bucket.remove(data.map((f) => `${folder}/${f.name}`))
    // Removing nothing would loop for ever
    if (removeErr || !removed.length) throw httpError(502, 'Could not delete the files')
  }
}

module.exports = { emptyFolder }

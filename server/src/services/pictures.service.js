// Uploaded pictures (club logos, covers, profile photos) in Supabase Storage.
// The bucket is public to read and only this server can write to it, so the
// routes that call these functions must check who is asking first.
const { randomUUID } = require('crypto')
const supabase = require('../config/supabase')
const { httpError } = require('../utils/httpError')

const BUCKET = 'pictures'

// Recognised by the file's first bytes, never by what the sender calls it
const TYPES = [
  { ext: 'jpg', mime: 'image/jpeg', matches: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  { ext: 'png', mime: 'image/png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', mime: 'image/webp', matches: (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
]

/** Stores a picture under `folder` and returns its public link. */
async function savePicture(folder, file) {
  const type = Buffer.isBuffer(file) && TYPES.find((t) => t.matches(file))
  if (!type) throw httpError(422, 'That file isn’t a JPG, PNG or WebP picture')

  // A new name each time, so browsers never show an older cached picture
  const path = `${folder}/${randomUUID()}.${type.ext}`
  const bucket = supabase.storage.from(BUCKET)
  const { error } = await bucket.upload(path, file, { contentType: type.mime, cacheControl: '31536000' })
  if (error) throw httpError(502, `Could not store the picture: ${error.message}`)
  return bucket.getPublicUrl(path).data.publicUrl
}

/**
 * Deletes a picture that is no longer used. Only files inside `folder` are
 * touched, so a link to someone else's picture (or to another site) is ignored.
 */
async function removePicture(folder, url) {
  const marker = `/storage/v1/object/public/${BUCKET}/${folder}/`
  const name = String(url || '').split(marker)[1]
  if (!name || !/^[\w-]+\.(jpg|png|webp)$/.test(name)) return
  const { error } = await supabase.storage.from(BUCKET).remove([`${folder}/${name}`])
  if (error) console.error('[pictures] could not delete an old picture:', error.message)
}

/** Deletes every picture in `folder`. Throws if any can't be removed. */
async function removeAllPictures(folder) {
  const bucket = supabase.storage.from(BUCKET)
  for (;;) {
    const { data, error } = await bucket.list(folder, { limit: 100 })
    if (error) throw httpError(502, `Could not delete the pictures: ${error.message}`)
    if (!data.length) return
    const { data: removed, error: removeErr } = await bucket.remove(data.map((f) => `${folder}/${f.name}`))
    // Removing nothing would loop for ever
    if (removeErr || !removed.length) throw httpError(502, 'Could not delete the pictures')
  }
}

module.exports = { savePicture, removePicture, removeAllPictures }

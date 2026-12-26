// Files attached to club posts. The bucket is private, so the routes must check
// that the sender manages the club, and listFiles checks who may open them.
const { randomUUID } = require('crypto')
const supabase = require('../config/supabase')
const { isClubAdmin } = require('../middleware/requireClubAdmin')
const { toPostFile } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')
const { emptyFolder } = require('../utils/storage')

const BUCKET = 'post-files'
const MAX_FILES = 5
const LINK_SECONDS = 60 * 60

// Recognised by the file's first bytes, never by its name or what the sender calls it
const TYPES = [
  { ext: 'pdf', mime: 'application/pdf', magic: Buffer.from('%PDF-') },
  { ext: 'png', mime: 'image/png', magic: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { ext: 'jpg', mime: 'image/jpeg', magic: Buffer.from([0xff, 0xd8, 0xff]) },
]

// The post, if it belongs to this club
async function findPost(clubId, postId) {
  const { data, error } = await supabase
    .from('announcements').select('id, audience').eq('id', postId).eq('club_id', clubId).maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Post not found')
  return data
}

async function fileRows(postId) {
  const { data, error } = await supabase.from('post_files').select('*').eq('post_id', postId).order('created_at')
  if (error) throw dbError(error)
  return data
}

async function addFile(clubId, postId, name, file) {
  await findPost(clubId, postId)
  // Shown to students and used as the download's name: no paths or control characters
  name = name.replace(/[\u0000-\u001f\u007f\\/]/g, '').trim()
  if (!name) throw httpError(422, 'The file needs a name')
  const type = Buffer.isBuffer(file) && TYPES.find((t) => file.subarray(0, t.magic.length).equals(t.magic))
  if (!type) throw httpError(422, 'Only PDF, PNG and JPG files can be attached')
  if ((await fileRows(postId)).length >= MAX_FILES) throw httpError(422, `A post can have ${MAX_FILES} files at most`)

  const path = `${clubId}/${postId}/${randomUUID()}.${type.ext}`
  const bucket = supabase.storage.from(BUCKET)
  const { error: upErr } = await bucket.upload(path, file, { contentType: type.mime })
  if (upErr) throw httpError(502, `Could not store the file: ${upErr.message}`)
  const { data, error } = await supabase
    .from('post_files').insert({ post_id: postId, name, mime_type: type.mime, size: file.length, path })
    .select().single()
  if (error) {
    await bucket.remove([path])
    throw dbError(error)
  }
  return toPostFile(data)
}

// The post's files with links that work for an hour. Members-only posts are
// for the club's followers and admins; anyone else is told there's no post.
async function listFiles(clubId, postId, user) {
  const post = await findPost(clubId, postId)
  if (post.audience === 'members' && !(await isClubAdmin(user, clubId))) {
    const { data: follow } = user
      ? await supabase.from('club_follows').select('club_id').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
      : { data: null }
    if (!follow) throw httpError(404, 'Post not found')
  }
  const bucket = supabase.storage.from(BUCKET)
  return Promise.all((await fileRows(postId)).map(async (row) => {
    const { data, error } = await bucket.createSignedUrl(row.path, LINK_SECONDS)
    if (error) throw httpError(502, `Could not open the file: ${error.message}`)
    // `download` makes the file arrive under the name it was uploaded with. Added
    // here because the library's own option encodes the name twice.
    return { ...toPostFile(row), url: `${data.signedUrl}&download=${encodeURIComponent(row.name)}` }
  }))
}

async function removeFile(clubId, postId, fileId) {
  await findPost(clubId, postId)
  const row = (await fileRows(postId)).find((f) => f.id === fileId)
  if (!row) throw httpError(404, 'File not found')
  const { error: rmErr } = await supabase.storage.from(BUCKET).remove([row.path])
  if (rmErr) throw httpError(502, `Could not delete the file: ${rmErr.message}`)
  const { error } = await supabase.from('post_files').delete().eq('id', fileId)
  if (error) throw dbError(error)
  return { deleted: true }
}

// Rows go with the post; the stored files have to be removed by hand
const removeAllFiles = (clubId, postId) => emptyFolder(BUCKET, `${clubId}/${postId}`)

module.exports = { addFile, listFiles, removeFile, removeAllFiles }

const supabase = require('../config/supabase')
const { toPost } = require('../utils/mappers')
const { httpError, dbError } = require('../utils/httpError')
const { notifyClubAudience } = require('./notifications.service')
const { removeAllFiles } = require('./postFiles.service')
const { removePicture } = require('./pictures.service')

/** Deletes a post's uploaded photo, unless another post still shows it. */
async function removeUnusedPhoto(clubId, url) {
  if (!url) return
  const { count, error } = await supabase
    .from('announcements').select('id', { count: 'exact', head: true }).eq('image_url', url)
  // Only this club's post photos are ever deleted, whatever the link says
  if (!error && count === 0) await removePicture(`clubs/${clubId}/posts`, url)
}

// ── Club posts (stored in the announcements table) ────────────────────────
async function listPosts() {
  const { data, error } = await supabase
    .from('announcements').select('*, post_files(*)').order('created_at', { ascending: false })
  if (error) throw dbError(error)
  return data.map(toPost)
}

function postRow(body) {
  const row = {}
  if (body.title !== undefined) row.title = body.title
  if (body.body !== undefined) row.body = body.body
  if (body.imageUrl !== undefined) row.image_url = body.imageUrl || null
  if (body.targetAudience !== undefined) row.audience = body.targetAudience === 'Members' ? 'members' : 'all'
  return row
}

async function addPost(clubId, body, user) {
  const [{ data: club }, { data: me }] = await Promise.all([
    supabase.from('clubs').select('name').eq('id', clubId).maybeSingle(),
    supabase.from('profiles').select('name').eq('id', user.id).maybeSingle(),
  ])
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      ...(body.id ? { id: body.id } : {}),
      club_id: clubId,
      club_name: club?.name || null,
      created_by: user.id,
      author_name: me?.name || null,
      ...postRow(body),
    })
    .select()
    .single()
  if (error) throw dbError(error)
  void notifyClubAudience({
    clubId,
    membersOnly: data.audience === 'members',
    type: 'announcement',
    title: (club) => `New post from ${club}`,
    body: data.title,
  })
  return toPost(data)
}

async function updatePost(clubId, postId, body) {
  const row = postRow(body)
  const before = row.image_url === undefined
    ? null
    : (await supabase.from('announcements').select('image_url').eq('id', postId).eq('club_id', clubId).maybeSingle()).data
  const { data, error } = await supabase
    .from('announcements')
    .update({ ...row, updated_at: new Date().toISOString() })
    .eq('id', postId)
    .eq('club_id', clubId)
    .select()
    .maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw httpError(404, 'Post not found')
  if (before && before.image_url !== data.image_url) await removeUnusedPhoto(clubId, before.image_url)
  return toPost(data)
}

async function deletePost(clubId, postId) {
  // Stored under the club's folder, so another club's files can't be touched
  await removeAllFiles(clubId, postId)
  const { data, error } = await supabase
    .from('announcements').delete().eq('id', postId).eq('club_id', clubId).select('image_url').maybeSingle()
  if (error) throw dbError(error)
  await removeUnusedPhoto(clubId, data?.image_url)
  return { deleted: true }
}

// ── Saves ("♡" on Discover cards) ─────────────────────────────────────────
async function listSaves(userId) {
  const { data, error } = await supabase.from('saves').select('item_kind, item_id').eq('user_id', userId).order('created_at')
  if (error) throw dbError(error)
  return data.map((r) => `${r.item_kind}:${r.item_id}`)
}

async function save(userId, kind, itemId) {
  const { error } = await supabase
    .from('saves')
    .upsert({ user_id: userId, item_kind: kind, item_id: itemId }, { onConflict: 'user_id,item_kind,item_id', ignoreDuplicates: true })
  if (error) throw dbError(error)
  return { saved: true }
}

async function unsave(userId, kind, itemId) {
  const { error } = await supabase.from('saves').delete().eq('user_id', userId).eq('item_kind', kind).eq('item_id', itemId)
  if (error) throw dbError(error)
  return { saved: false }
}

module.exports = { listPosts, addPost, updatePost, deletePost, listSaves, save, unsave }

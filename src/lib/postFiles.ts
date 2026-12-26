import type { PostAttachment } from '../data/types'
import { authedRequest, writesSettled } from './backend'
import { setPostFiles } from './db'

const path = (clubId: string, postId: string) => `/clubs/${clubId}/posts/${postId}/files`

/** A post's files with links to open them, which work for an hour. */
export async function fetchPostFiles(clubId: string, postId: string): Promise<(PostAttachment & { url: string })[]> {
  return (await authedRequest<{ files: (PostAttachment & { url: string })[] }>(path(clubId, postId))).files
}

/**
 * Sends a post's file changes, once the post itself is saved.
 * Returns what went wrong, or null.
 */
export async function savePostFiles(clubId: string, postId: string, added: File[], removedIds: string[]): Promise<string | null> {
  await writesSettled()
  let problem: string | null = null
  const attempt = async (what: string, request: () => Promise<unknown>) => {
    try {
      await request()
    } catch (err) {
      problem ??= `Couldn’t ${what}: ${err instanceof Error ? err.message : 'please try again'}`
    }
  }
  // Removals first, so they make room for new files
  for (const id of removedIds) {
    await attempt('remove a file', () => authedRequest(`${path(clubId, postId)}/${id}`, { method: 'DELETE' }))
  }
  for (const file of added) {
    await attempt(`attach “${file.name}”`, () =>
      authedRequest(`${path(clubId, postId)}?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file }))
  }
  // Show what the server really has
  try {
    const files = await fetchPostFiles(clubId, postId)
    setPostFiles(postId, files.map(({ id, name, type, mimeType, size }) => ({ id, name, type, mimeType, size })))
  } catch {
    // The post itself wasn't saved; that has its own message
  }
  return problem
}

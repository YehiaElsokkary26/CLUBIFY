/**
 * Turns a picture the user picked into something the app can save: it is
 * shrunk first (phone photos are several MB), then uploaded, and the server
 * returns a short link to it. Offline or as a guest there is nowhere to upload,
 * so the shrunk picture itself is returned as a data: URL.
 */
import { authedRequest, BACKEND_ENABLED, getToken } from './backend'

const MAX_BYTES = 2 * 1024 * 1024 // the server's limit

export const PICTURE_SIZE = { logo: 512, cover: 1600, avatar: 512 }

/** Scales the picture so its longer side is at most `maxSide` pixels. */
async function shrink(file: File, maxSide: number): Promise<Blob> {
  let image: ImageBitmap
  try {
    // Phone photos record which way up they are; keep them upright
    image = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Couldn’t read that file. Please choose a JPG or PNG picture.')
  }

  const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Couldn’t prepare that picture.')
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()

  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85))
  // WebP keeps a logo's see-through background (some browsers give PNG instead)
  let blob = await encode(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp')
  if (blob && blob.size > MAX_BYTES) {
    // JPEG has no transparency, so paint white behind the picture first
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    blob = await encode('image/jpeg')
  }
  if (!blob) throw new Error('Couldn’t prepare that picture.')
  return blob
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Couldn’t read that picture.'))
    reader.readAsDataURL(blob)
  })
}

export interface PickedPicture { blob: Blob; preview: string }

/** Shrinks a picked picture now, ready to show and to send later. */
export async function preparePicture(file: File, maxSide: number): Promise<PickedPicture> {
  const blob = await shrink(file, maxSide)
  return { blob, preview: await toDataUrl(blob) }
}

/** `path` is the upload address, such as `avatar/<user id>`. */
export async function sendPicture(path: string, picture: PickedPicture): Promise<string> {
  if (!BACKEND_ENABLED || !getToken()) return picture.preview
  const { url } = await authedRequest<{ url: string }>(`/upload/${path}`, { method: 'POST', body: picture.blob })
  return url
}

export async function uploadPicture(path: string, file: File, maxSide: number): Promise<string> {
  return sendPicture(path, await preparePicture(file, maxSide))
}

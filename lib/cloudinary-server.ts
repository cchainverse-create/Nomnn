import { createHash } from 'node:crypto'

export type CloudinaryCredentials = { cloudName: string; apiKey: string; apiSecret: string }

export function getCloudinaryCredentials(): CloudinaryCredentials | null {
  const rawUrl = process.env.CLOUDINARY_URL?.trim()
  if (!rawUrl) return null

  try {
    const url = new URL(rawUrl)
    if (url.protocol !== 'cloudinary:' || !url.hostname || !url.username || !url.password) return null
    return {
      cloudName: url.hostname,
      apiKey: decodeURIComponent(url.username),
      apiSecret: decodeURIComponent(url.password),
    }
  } catch {
    return null
  }
}

export function signCloudinaryUpload(folder: string, credentials: CloudinaryCredentials) {
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signature = createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${credentials.apiSecret}`).digest('hex')
  return { folder, timestamp, signature }
}

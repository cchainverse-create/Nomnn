import { createHash } from 'node:crypto'
import { apiErrorResponse, requireAdmin } from '@/lib/firebase-admin'

export const runtime = 'nodejs'

const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const audioTypes = new Set(['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav'])
const maxImageSize = 10 * 1024 * 1024
const maxAudioSize = 100 * 1024 * 1024

function getCloudinaryCredentials() {
  const rawUrl = process.env.CLOUDINARY_URL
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

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  let originUrl: URL
  try {
    originUrl = new URL(origin ?? '')
  } catch {
    return Response.json({ error: 'Энэ хүсэлт зөвшөөрөгдөөгүй байна.' }, { status: 403 })
  }
  if (!origin || originUrl.origin !== new URL(request.url).origin) {
    return Response.json({ error: 'Энэ хүсэлт зөвшөөрөгдөөгүй байна.' }, { status: 403 })
  }

  try {
    await requireAdmin(request)
  } catch (error) {
    return apiErrorResponse(error)
  }

  const credentials = getCloudinaryCredentials()
  if (!credentials) return Response.json({ error: 'Cloudinary тохиргоо дутуу байна.' }, { status: 503 })

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > maxAudioSize + 1024 * 1024) {
    return Response.json({ error: 'Файлын хэмжээ 100 MB-аас хэтэрч болохгүй.' }, { status: 413 })
  }

  const form = await request.formData()
  const file = form.get('file')
  const purpose = form.get('purpose')
  if (typeof file === 'string' || !file || !(purpose === 'book-cover' || purpose === 'audio' || purpose === 'payment-receipt')) {
    return Response.json({ error: 'Файл эсвэл зориулалт буруу байна.' }, { status: 400 })
  }

  const isImage = purpose === 'book-cover' || purpose === 'payment-receipt'
  const allowedTypes = isImage ? imageTypes : audioTypes
  const maxSize = isImage ? maxImageSize : maxAudioSize
  if (!allowedTypes.has(file.type)) {
    return Response.json({ error: isImage ? 'JPEG, PNG, WebP эсвэл AVIF зураг оруулна уу.' : 'MP3, M4A, AAC, OGG эсвэл WAV аудио оруулна уу.' }, { status: 415 })
  }
  if (file.size === 0) {
    return Response.json({ error: 'Хоосон файл байршуулж болохгүй.' }, { status: 400 })
  }
  if (file.size > maxSize) {
    return Response.json({ error: `Файлын хэмжээ ${isImage ? '10 MB' : '100 MB'}-аас хэтэрч болохгүй.` }, { status: 413 })
  }

  const resourceType = isImage ? 'image' : 'video'
  const folder = `nom/${purpose}`
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${credentials.apiSecret}`
  const signature = createHash('sha1').update(signatureBase).digest('hex')
  const uploadForm = new FormData()
  uploadForm.set('file', file)
  uploadForm.set('api_key', credentials.apiKey)
  uploadForm.set('folder', folder)
  uploadForm.set('timestamp', timestamp)
  uploadForm.set('signature', signature)

  let cloudinaryResponse: Response
  try {
    cloudinaryResponse = await fetch(`https://api.cloudinary.com/v1_1/${credentials.cloudName}/${resourceType}/upload`, {
      method: 'POST',
      body: uploadForm,
    })
  } catch {
    return Response.json({ error: 'Cloudinary үйлчилгээтэй холбогдож чадсангүй.' }, { status: 502 })
  }

  const result = await cloudinaryResponse.json() as {
    public_id?: string
    secure_url?: string
    bytes?: number
    error?: { message?: string }
  }
  if (!cloudinaryResponse.ok || !result.secure_url || !result.public_id) {
    return Response.json({ error: result.error?.message ?? 'Cloudinary файл хадгалж чадсангүй.' }, { status: 502 })
  }

  return Response.json({
    id: result.public_id,
    url: result.secure_url,
    name: file.name,
    size: result.bytes ?? file.size,
    type: file.type,
    createdAt: new Date().toISOString(),
  })
}

import { getFirebaseAuth } from '@/lib/firebase-client'

export type CloudinaryUploadPurpose = 'book-cover' | 'audio' | 'payment-qr'
export type CloudinaryAsset = { id: string; url: string; name: string; size: number; type: string; provider?: 'cloudinary' | 'firebase-storage'; createdAt: string }

const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const audioTypes = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav']

// Windows reports some audio files with an unusual or empty type, so the extension also counts.
const audioExtensions = /\.(mp3|m4a|aac|ogg|wav)$/i

function assertUploadable(file: File, purpose: CloudinaryUploadPurpose) {
  const isAudio = purpose === 'audio'
  if (!(isAudio ? audioTypes : imageTypes).includes(file.type) && !(isAudio && audioExtensions.test(file.name))) {
    throw new Error(isAudio ? 'MP3, M4A, AAC, OGG эсвэл WAV аудио оруулна уу.' : 'JPEG, PNG, WebP эсвэл AVIF зураг оруулна уу.')
  }
  const maxMegabytes = isAudio ? 100 : 10
  if (file.size === 0) throw new Error('Хоосон файл байршуулж болохгүй.')
  if (file.size > maxMegabytes * 1024 * 1024) throw new Error(`Файлын хэмжээ ${maxMegabytes} MB-аас хэтэрч болохгүй.`)
}

type SendResult = { ok: boolean; body: Record<string, unknown> }

// fetch cannot report upload progress, and an audio book can take minutes to send.
function send(url: string, form: FormData, headers: Record<string, string>, onProgress?: (percent: number) => void): Promise<SendResult> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', url)
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value)
    request.upload.onprogress = event => { if (event.lengthComputable) onProgress?.(Math.round(event.loaded / event.total * 100)) }
    request.onerror = () => reject(new Error('Файл байршуулах үед сүлжээний холболт тасарлаа. Дахин оролдоно уу.'))
    request.onload = () => {
      try {
        resolve({ ok: request.status >= 200 && request.status < 300, body: JSON.parse(request.responseText) as Record<string, unknown> })
      } catch {
        reject(new Error('Файл байршуулж чадсангүй.'))
      }
    }
    request.send(form)
  })
}

export async function uploadCloudinaryFile(file: File, purpose: CloudinaryUploadPurpose, onProgress?: (percent: number) => void): Promise<CloudinaryAsset> {
  assertUploadable(file, purpose)
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('Файл байршуулхын тулд админ нэвтрэх шаардлагатай.')
  const authorization = { Authorization: `Bearer ${await user.getIdToken()}` }

  const signResponse = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: { ...authorization, 'Content-Type': 'application/json' },
    body: JSON.stringify({ purpose }),
  })
  const signed = await signResponse.json() as { configured?: boolean; uploadUrl?: string; fields?: Record<string, string>; error?: string }
  if (!signResponse.ok) throw new Error(signed.error ?? 'Файл байршуулах зөвшөөрөл авч чадсангүй.')

  const form = new FormData()
  form.set('file', file)

  if (!signed.configured || !signed.uploadUrl) {
    // Without Cloudinary the server stores the file in Firebase Storage.
    form.set('purpose', purpose)
    const { ok, body } = await send('/api/cloudinary/upload', form, authorization, onProgress)
    if (!ok || typeof body.url !== 'string') throw new Error(typeof body.error === 'string' ? body.error : 'Файл байршуулж чадсангүй.')
    return body as CloudinaryAsset
  }

  for (const [name, value] of Object.entries(signed.fields ?? {})) form.set(name, value)
  const { ok, body } = await send(signed.uploadUrl, form, {}, onProgress)
  if (!ok || typeof body.secure_url !== 'string' || typeof body.public_id !== 'string') {
    const message = (body.error as { message?: string } | undefined)?.message
    throw new Error(message ? `Cloudinary: ${message}` : 'Cloudinary файл хадгалж чадсангүй.')
  }
  return {
    id: body.public_id,
    url: body.secure_url,
    name: file.name,
    size: typeof body.bytes === 'number' ? body.bytes : file.size,
    type: file.type || (purpose === 'audio' ? 'audio/mpeg' : ''),
    provider: 'cloudinary',
    createdAt: new Date().toISOString(),
  }
}

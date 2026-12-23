import { getFirebaseAuth } from '@/lib/firebase-client'

export type CloudinaryUploadPurpose = 'book-cover' | 'audio' | 'payment-receipt'
export type CloudinaryAsset = { id: string; url: string; name: string; size: number; type: string; createdAt: string }

export async function uploadCloudinaryFile(file: File, purpose: CloudinaryUploadPurpose): Promise<CloudinaryAsset> {
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('Файл байршуулхын тулд админ нэвтрэх шаардлагатай.')
  const form = new FormData()
  form.set('file', file)
  form.set('purpose', purpose)

  const token = await user.getIdToken()
  const response = await fetch('/api/cloudinary/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  const result = await response.json() as CloudinaryAsset | { error?: string }
  if (!response.ok || !('url' in result)) {
    throw new Error('error' in result && result.error ? result.error : 'Файл байршуулж чадсангүй.')
  }

  return result
}

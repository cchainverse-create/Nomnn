import { getStorage } from 'firebase-admin/storage'
import { classifyFirebaseFailure } from '@/lib/firebase-admin-config.mjs'
import { getFirebaseAdminApp, getFirebaseAdminDatabase } from '@/lib/firebase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function unavailable() {
  return Response.json({ status: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}

export async function GET() {
  try {
    const app = getFirebaseAdminApp()
    const credential = app.options.credential
    if (!credential) return unavailable()
    await credential.getAccessToken()
  } catch (error) {
    console.error('Firebase health check unavailable:', classifyFirebaseFailure(error))
    return unavailable()
  }

  let databaseConnected = false
  let storageConnected = false
  try {
    await (await getFirebaseAdminDatabase()).ref('siteData/revision').get()
    databaseConnected = true
  } catch (error) {
    console.error('Firebase health check unavailable:', classifyFirebaseFailure(error, 'rtdb'))
  }
  try {
    // Media lives in Cloudinary on the free plan; the bucket only matters without it.
    if (!process.env.CLOUDINARY_URL?.trim()) {
      const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim()
      if (!bucketName) return unavailable()
      await getStorage(getFirebaseAdminApp()).bucket(bucketName).getMetadata()
    }
    storageConnected = true
  } catch (error) {
    console.error('Firebase health check unavailable:', classifyFirebaseFailure(error, 'storage'))
  }

  return databaseConnected && storageConnected
    ? Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
    : unavailable()
}

import { applicationDefault, cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getDatabase } from 'firebase-admin/database'
import type { DecodedIdToken } from 'firebase-admin/auth'

let firebaseAdminApp: App | null = null

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

export function getFirebaseAdminApp(): App {
  if (firebaseAdminApp) return firebaseAdminApp
  const existing = getApps().find(app => app.name === '[DEFAULT]')
  if (existing) {
    firebaseAdminApp = existing
    return existing
  }

  const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL
  if (!databaseURL) throw new Error('Firebase Realtime Database URL тохируулаагүй байна.')

  let credential
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (serviceAccountJson) {
    try {
      credential = cert(JSON.parse(serviceAccountJson))
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON тохиргоо буруу байна.')
    }
  } else {
    credential = applicationDefault()
  }

  firebaseAdminApp = initializeApp({ credential, databaseURL })
  return firebaseAdminApp
}

export function getFirebaseAdminDatabase() {
  return getDatabase(getFirebaseAdminApp())
}

export async function verifyFirebaseIdToken(request: Request): Promise<DecodedIdToken> {
  const authorization = request.headers.get('authorization')
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!token) throw new ApiError(401, 'Админ нэвтрэлт шаардлагатай.')

  try {
    return await getAuth(getFirebaseAdminApp()).verifyIdToken(token)
  } catch {
    throw new ApiError(401, 'Нэвтрэх эрхийн хугацаа дууссан байна. Дахин нэвтэрнэ үү.')
  }
}

export async function requireAdmin(request: Request): Promise<DecodedIdToken> {
  const user = await verifyFirebaseIdToken(request)
  const adminSnapshot = await getFirebaseAdminDatabase().ref(`admins/${user.uid}`).get()
  if (adminSnapshot.val() !== true) throw new ApiError(403, 'Энэ хэрэглэгчид админы эрх олгогдоогүй байна.')
  return user
}

export function requireSameOrigin(request: Request): void {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    throw new ApiError(403, 'Энэ хүсэлт зөвшөөрөгдөөгүй байна.')
  }
}

export function apiErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status })
  }
  console.error('Firebase API request failed:', error)
  return Response.json({ error: 'Серверийн хүсэлтийг боловсруулахад алдаа гарлаа.' }, { status: 500 })
}

import { readFileSync } from 'node:fs'
import { applicationDefault, cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { enableLogging, getDatabase } from 'firebase-admin/database'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { classifyFirebaseFailure, FirebaseAdminConfigError, parseServiceAccountJson } from '@/lib/firebase-admin-config.mjs'

// Prevent the RTDB SDK from printing raw provider errors to server logs.
enableLogging(false)

let firebaseAdminApp: App | null = null

export const CLOCK_SKEW_MESSAGE = 'Серверийн компьютерын цаг буруу байгаа тул Firebase холболтыг зөвшөөрсөнгүй. Цагаа интернэтээр тааруулаад серверээ дахин эхлүүлнэ үү.'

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
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim()

  let credential
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()
  if (serviceAccountJson !== undefined) {
    if (!serviceAccountJson.trim()) throw new FirebaseAdminConfigError('missing_credential')
    credential = cert(parseServiceAccountJson(serviceAccountJson, projectId) as Parameters<typeof cert>[0])
  } else if (credentialPath) {
    let fileContents: string
    try {
      fileContents = readFileSync(credentialPath, 'utf8')
    } catch {
      throw new FirebaseAdminConfigError('credential_file_unavailable')
    }
    credential = cert(parseServiceAccountJson(fileContents, projectId) as Parameters<typeof cert>[0])
  } else {
    if (process.env.VERCEL === '1') throw new FirebaseAdminConfigError('missing_credential')
    credential = applicationDefault()
  }

  firebaseAdminApp = initializeApp({ credential, databaseURL, projectId, storageBucket })
  return firebaseAdminApp
}

let credentialAccepted = false

/**
 * The database SDK retries a refused credential forever, which leaves requests hanging.
 * Requesting a token first turns that into an immediate, explainable error.
 */
export async function getFirebaseAdminDatabase() {
  const app = getFirebaseAdminApp()
  if (!credentialAccepted && !process.env.FIREBASE_DATABASE_EMULATOR_HOST) {
    await app.options.credential?.getAccessToken()
    credentialAccepted = true
  }
  return getDatabase(app)
}

/**
 * Runs a transaction whose handler may abort by returning undefined.
 * The SDK first calls the handler with null when nothing is cached locally, and aborting on that
 * call would end the transaction before the real value arrives. Returning null instead makes the
 * server reject the attempt and retry with the stored value.
 */
export async function runDatabaseTransaction(path: string, update: (current: unknown) => unknown) {
  const reference = (await getFirebaseAdminDatabase()).ref(path)
  const exists = (await reference.get()).exists()
  return reference.transaction(current => current === null && exists ? null : update(current), undefined, false)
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
  const adminSnapshot = await (await getFirebaseAdminDatabase()).ref(`admins/${user.uid}`).get()
  if (adminSnapshot.val() !== true) throw new ApiError(403, 'Энэ хэрэглэгчид админы эрх олгогдоогүй байна.')
  return user
}

/** Admin pages use a session cookie because a raw ID token expires after one hour. */
export async function requireAdminSession(cookie: string): Promise<void> {
  const user = await getAuth(getFirebaseAdminApp()).verifySessionCookie(cookie)
  const adminSnapshot = await (await getFirebaseAdminDatabase()).ref(`admins/${user.uid}`).get()
  if (adminSnapshot.val() !== true) throw new ApiError(403, 'Энэ хэрэглэгчид админы эрх олгогдоогүй байна.')
}

export function requireSameOrigin(request: Request): void {
  const origin = request.headers.get('origin')
  if (!origin) return
  // Behind a proxy or on a LAN address request.url may hold the internal host, so the Host header is accepted too.
  const hosts = [new URL(request.url).host, request.headers.get('host')]
  if (!URL.canParse(origin) || !hosts.includes(new URL(origin).host)) {
    throw new ApiError(403, 'Энэ хүсэлт зөвшөөрөгдөөгүй байна.')
  }
}

export function apiErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status })
  }
  const category = classifyFirebaseFailure(error)
  console.error('Firebase API request failed:', category)
  if (category === 'clock_skew') return Response.json({ error: CLOCK_SKEW_MESSAGE }, { status: 503 })
  return Response.json({ error: 'Серверийн хүсэлтийг боловсруулахад алдаа гарлаа.' }, { status: 500 })
}

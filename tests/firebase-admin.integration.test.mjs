import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { after } from 'node:test'
import { applicationDefault, cert, deleteApp, initializeApp } from 'firebase-admin/app'
import { enableLogging, getDatabase } from 'firebase-admin/database'
import { getStorage } from 'firebase-admin/storage'
import { classifyFirebaseFailure, parseServiceAccountJson } from '../lib/firebase-admin-config.mjs'

// Load local names only for opt-in tests. Values are never printed.
try {
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!match || process.env[match[1]] !== undefined) continue
    let value = match[2]
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
    process.env[match[1]] = value
  }
} catch {}

const enabled = process.env.NOM_FIREBASE_INTEGRATION === '1'
enableLogging(false)
let app
let credential
let setupError
let tokenError
if (enabled) {
  try {
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()
    const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.trim()
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim()
    if (!databaseURL || !storageBucket) throw Object.assign(new Error(), { code: 'missing_firebase_endpoint' })
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON !== undefined) {
      if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim()) throw Object.assign(new Error(), { code: 'missing_credential' })
      credential = cert(parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON, projectId))
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()) {
      const json = readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS.trim(), 'utf8')
      credential = cert(parseServiceAccountJson(json, projectId))
    } else if (process.env.VERCEL === '1') {
      throw Object.assign(new Error(), { code: 'missing_credential' })
    } else {
      credential = applicationDefault()
    }
    app = initializeApp({ credential, projectId, databaseURL, storageBucket }, 'nom-firebase-integration-test')
    try {
      await credential.getAccessToken()
    } catch (error) {
      tokenError = error
    }
  } catch (error) {
    setupError = error
  }
}

// An open Realtime Database socket would keep the test process alive.
after(async () => { if (app) await deleteApp(app) })

test('Firebase Admin obtains a Google OAuth token (opt-in integration)', { skip: !enabled }, async () => {
  const failure = setupError ?? tokenError
  assert.equal(failure ? classifyFirebaseFailure(failure) : null, null, failure ? classifyFirebaseFailure(failure) : undefined)
})

test('Firebase Realtime Database safe read (opt-in integration)', { skip: !enabled || !!setupError || !!tokenError }, async () => {
  try {
    await getDatabase(app).ref('siteData/revision').get()
  } catch (error) {
    assert.fail(classifyFirebaseFailure(error, 'rtdb'))
  }
})

test('Firebase Storage bucket metadata permission (opt-in integration)', { skip: !enabled || !!setupError || !!tokenError }, async () => {
  try {
    await getStorage(app).bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET.trim()).getMetadata()
  } catch (error) {
    assert.fail(classifyFirebaseFailure(error, 'storage'))
  }
})

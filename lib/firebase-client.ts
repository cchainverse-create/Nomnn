import { getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase, type Database } from 'firebase/database'

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

const requiredConfig = ['apiKey', 'databaseURL', 'projectId', 'appId'] as const

// Set only for local testing against `firebase emulators:start`; never on Vercel.
const useEmulator = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === '1'

export const STORE_DATA_PATH = 'siteData'
let database: Database | null = null
let auth: Auth | null = null

export function getFirebaseApp() {
  const missingConfig = requiredConfig.filter(key => !config[key])
  if (missingConfig.length) {
    throw new Error(`Firebase тохиргоо дутуу байна: ${missingConfig.join(', ')}`)
  }
  return getApps().find(item => item.name === '[DEFAULT]') ?? initializeApp(config)
}

export function getFirebaseDatabase(): Database {
  if (!database) {
    database = getDatabase(getFirebaseApp())
    if (useEmulator) connectDatabaseEmulator(database, '127.0.0.1', 9000)
  }
  return database
}

export function getFirebaseAuth(): Auth {
  if (!auth) {
    auth = getAuth(getFirebaseApp())
    if (useEmulator) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  }
  return auth
}

'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { getFirebaseAuth } from '@/lib/firebase-client'

type FirebaseAuthContextValue = {
  user: User | null
  isAdmin: boolean
  loading: boolean
  adminError: string | null
  refreshAdmin: (currentUser?: User) => Promise<boolean>
  logout: () => Promise<void>
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null)

async function getAdminStatus(user: User): Promise<{ isAdmin: boolean; error: string | null }> {
  const token = await user.getIdToken()
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 10000)
  let response: Response
  try {
    response = await fetch('/api/admin/session', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: controller.signal,
    })
  } finally {
    window.clearTimeout(timeout)
  }
  const result = await response.json() as { email?: string; error?: string }
  if (!response.ok) return { isAdmin: false, error: result.error ?? 'Энэ хэрэглэгчид админы эрх олгогдоогүй байна.' }
  const sessionResponse = await fetch('/api/admin/session', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
  if (!sessionResponse.ok) {
    const sessionResult = await sessionResponse.json() as { error?: string }
    return { isAdmin: false, error: sessionResult.error ?? 'Админы серверийн session үүсгэж чадсангүй.' }
  }
  return { isAdmin: true, error: null }
}

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [adminError, setAdminError] = useState<string | null>(null)
  const adminCheckId = useRef(0)

  const checkAdmin = useCallback(async (currentUser: User | null, isActive: () => boolean = () => true) => {
    const requestId = ++adminCheckId.current
    const isCurrent = () => isActive() && requestId === adminCheckId.current
    setIsAdmin(false)
    setAdminError(null)
    if (!currentUser) {
      if (isCurrent()) setLoading(false)
      return false
    }

    setLoading(true)
    try {
      const result = await getAdminStatus(currentUser)
      if (!isCurrent()) return false
      setIsAdmin(result.isAdmin)
      setAdminError(result.error)
      return result.isAdmin
    } catch (error) {
      if (isCurrent()) setAdminError(error instanceof Error ? error.message : 'Админы эрхийг шалгаж чадсангүй.')
      return false
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    let unsubscribe: () => void = () => {}
    const initializationTimeout = window.setTimeout(() => {
      if (!active) return
      setAdminError('Firebase нэвтрэлтийн шалгалт хугацаандаа хариу өгсөнгүй. Холболтоо шалгаад хуудсыг дахин ачаална уу.')
      setLoading(false)
    }, 12000)

    try {
      unsubscribe = onAuthStateChanged(getFirebaseAuth(), async currentUser => {
        if (!active) return
        window.clearTimeout(initializationTimeout)
        setUser(currentUser)
        void checkAdmin(currentUser, () => active)
      })
    } catch (error) {
      window.clearTimeout(initializationTimeout)
      setAdminError(error instanceof Error ? error.message : 'Firebase Auth тохиргоо буруу байна.')
      setLoading(false)
    }

    return () => {
      active = false
      window.clearTimeout(initializationTimeout)
      unsubscribe()
    }
  }, [checkAdmin])

  const refreshAdmin = useCallback((currentUser = user) => checkAdmin(currentUser), [checkAdmin, user])

  const logout = useCallback(async () => {
    if (user) {
      try {
        await fetch('/api/admin/session', { method: 'DELETE', headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: 'no-store' })
      } catch {
        // Firebase sign-out still clears the client session if the server is unavailable.
      }
    }
    try {
      await fetch('/api/guest', { method: 'DELETE', cache: 'no-store' })
    } catch {
      // Signing out of Firebase must still work while the server is unavailable.
    }
    await signOut(getFirebaseAuth())
    setUser(null)
    setIsAdmin(false)
    setAdminError(null)
  }, [user])
  const value = useMemo(() => ({ user, isAdmin, loading, adminError, refreshAdmin, logout }), [user, isAdmin, loading, adminError, refreshAdmin, logout])
  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const value = useContext(FirebaseAuthContext)
  if (!value) throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider')
  return value
}

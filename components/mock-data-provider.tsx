'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { onValue, ref } from 'firebase/database'
import { emptyStoreData, finalizeStoreUpdate, parseStoredStoreData, type CheckoutDetails, type MockData } from '@/lib/mock-data'
import { getFirebaseDatabase } from '@/lib/firebase-client'
import { useFirebaseAuth } from './firebase-auth-provider'

type GuestData = {
  cart: MockData['cart']
  customer: MockData['customers'][number] | null
  orders: MockData['orders']
  payments: MockData['payments']
}

export type QpayState = { enabled: boolean; settled?: boolean; qrImage?: string; links?: { name: string; description: string; link: string }[] }

type MockDataContextValue = {
  data: MockData
  updateData: (updater: (current: MockData) => MockData) => Promise<boolean>
  addToCart: (bookSlug: string) => Promise<boolean>
  addAudioToCart: (audioBookId: string) => Promise<boolean>
  setCartQuantity: (bookSlug: string, quantity: number) => Promise<boolean>
  removeFromCart: (bookSlug: string) => Promise<boolean>
  placeOrder: (details: CheckoutDetails) => Promise<string>
  reportOrderPayment: (orderId: string, receiptReference: string) => Promise<void>
  /** Loads the order's QPay QR code and asks QPay whether it has been paid. */
  syncQpay: (orderId: string) => Promise<QpayState>
  refreshGuestData: () => Promise<boolean>
  loading: boolean
  isAdmin: boolean
  /** True once the full store data, not just the public catalog, is loaded. */
  adminReady: boolean
  storageWarning: string | null
  dismissStorageWarning: () => void
}

const ADMIN_POLL_INTERVAL = 30_000
const REVISION_CONFLICT = 409

class ConflictError extends Error {}

const MockDataContext = createContext<MockDataContextValue | null>(null)

async function responseError(response: Response): Promise<string> {
  const body = await response.json() as { error?: string }
  return body.error ?? 'Firebase хүсэлтийг боловсруулахад алдаа гарлаа.'
}

export function MockDataProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const inAdmin = pathname.startsWith('/admin')
  const { user, isAdmin, loading: authLoading } = useFirebaseAuth()
  const [publicData, setPublicData] = useState<MockData>(emptyStoreData)
  const [adminData, setAdminData] = useState<MockData | null>(null)
  const [guestData, setGuestData] = useState<GuestData>({ cart: [], customer: null, orders: [], payments: [] })
  const [publicLoading, setPublicLoading] = useState(true)
  const [adminLoading, setAdminLoading] = useState(false)
  const [guestLoading, setGuestLoading] = useState(true)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const adminDataRef = useRef<MockData | null>(null)
  const pendingSavesRef = useRef(0)
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    try {
      const unsubscribe = onValue(ref(getFirebaseDatabase(), 'publicCatalog'), snapshot => {
        if (!snapshot.exists()) {
          setPublicData(emptyStoreData)
          setPublicLoading(false)
          return
        }
        const catalog = parseStoredStoreData(snapshot.val())
        if (!catalog) {
          setStorageWarning('Firebase нийтийн каталогийн бүтэц буруу байна.')
          setPublicLoading(false)
          return
        }
        // Older publicCatalog snapshots may contain media URLs; keep the browser copy safe even before admin syncs the RTDB read model.
        setPublicData({ ...catalog, audioBooks: catalog.audioBooks.map(audio => ({ ...audio, file: audio.file ? { name: audio.file.name, size: audio.file.size, type: audio.file.type } : null })) })
        setPublicLoading(false)
        setStorageWarning(null)
      }, error => {
        setStorageWarning(`Нийтийн каталогийг уншиж чадсангүй: ${error.message}`)
        setPublicLoading(false)
      })
      return unsubscribe
    } catch (error) {
      setStorageWarning(error instanceof Error ? error.message : 'Firebase тохиргоо буруу байна.')
      setPublicLoading(false)
      return undefined
    }
  }, [])

  const refreshGuestData = useCallback(async () => {
    try {
      const token = user ? await user.getIdToken() : ''
      const response = await fetch('/api/guest', { cache: 'no-store', credentials: 'include', headers: token ? { Authorization: `Bearer ${token}` } : undefined })
      if (!response.ok) throw new Error(await responseError(response))
      const result = await response.json() as GuestData
      setGuestData({
        cart: Array.isArray(result.cart) ? result.cart : [],
        customer: result.customer ?? null,
        orders: Array.isArray(result.orders) ? result.orders : [],
        payments: Array.isArray(result.payments) ? result.payments : [],
      })
      setStorageWarning(null)
      return true
    } catch (error) {
      setStorageWarning(error instanceof Error ? error.message : 'Хэрэглэгчийн мэдээллийг уншиж чадсангүй.')
      return false
    } finally {
      setGuestLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (pathname === '/admin/login') {
      setGuestLoading(false)
      return
    }
    void refreshGuestData()
  }, [pathname, refreshGuestData])

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) {
      adminDataRef.current = null
      setAdminData(null)
      setAdminLoading(false)
      return
    }
    if (!adminDataRef.current) setAdminLoading(true)
    try {
      const token = await user.getIdToken()
      const response = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      if (!response.ok) throw new Error(await responseError(response))
      const data = parseStoredStoreData(await response.json())
      if (!data) throw new Error('Админы өгөгдлийн бүтэц буруу байна.')
      adminDataRef.current = data
      setAdminData(data)
      setStorageWarning(null)
    } catch (error) {
      setStorageWarning(error instanceof Error ? error.message : 'Админы өгөгдлийг уншиж чадсангүй.')
    } finally {
      setAdminLoading(false)
    }
  }, [user, isAdmin])

  useEffect(() => {
    if (!authLoading) void loadAdminData()
  }, [authLoading, loadAdminData])

  // Private orders are not readable from the browser, so an open admin page asks the server for changes.
  useEffect(() => {
    if (!user || !isAdmin || !inAdmin) return
    const poll = async () => {
      const held = adminDataRef.current
      if (!held || pendingSavesRef.current > 0 || document.visibilityState !== 'visible') return
      try {
        const response = await fetch(`/api/admin/data?since=${held.revision}`, { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: 'no-store' })
        if (!response.ok) return
        const body = await response.json() as { unchanged?: boolean }
        const next = body.unchanged ? null : parseStoredStoreData(body)
        // Skip the result if a save started or finished while this request was in flight.
        if (!next || pendingSavesRef.current > 0 || adminDataRef.current !== held) return
        adminDataRef.current = next
        setAdminData(next)
      } catch {
        // A missed poll is retried on the next tick.
      }
    }
    const timer = window.setInterval(() => void poll(), ADMIN_POLL_INTERVAL)
    const onVisible = () => void poll()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [user, isAdmin, inAdmin])

  const saveUpdate = useCallback(async (updater: (current: MockData) => MockData) => {
    if (!isAdmin || !user || !adminDataRef.current) {
      setStorageWarning('Өөрчлөлт хийх админы эрх шаардлагатай.')
      return false
    }

    const save = async (base: MockData) => {
      const optimistic = finalizeStoreUpdate(updater(base), user.uid)
      adminDataRef.current = optimistic
      setAdminData(optimistic)
      try {
        const response = await fetch('/api/admin/data', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ expectedRevision: base.revision, data: optimistic }),
        })
        if (!response.ok) {
          const message = await responseError(response)
          throw response.status === REVISION_CONFLICT ? new ConflictError(message) : new Error(message)
        }
        const result = await response.json() as { data: unknown; warning?: string | null }
        const committed = parseStoredStoreData(result.data)
        if (!committed) throw new Error('Хадгалсан өгөгдлийг шалгаж чадсангүй.')
        adminDataRef.current = committed
        setAdminData(committed)
        setStorageWarning(result.warning ?? null)
      } catch (error) {
        adminDataRef.current = base
        setAdminData(base)
        throw error
      }
    }

    try {
      try {
        await save(adminDataRef.current)
      } catch (error) {
        if (!(error instanceof ConflictError)) throw error
        // A new order often arrives while an admin is editing: reapply the change to the latest data once.
        const revision = adminDataRef.current.revision
        await loadAdminData()
        if (adminDataRef.current.revision === revision) throw error
        await save(adminDataRef.current)
      }
      return true
    } catch (error) {
      setStorageWarning(error instanceof Error ? error.message : 'Өөрчлөлтийг хадгалж чадсангүй.')
      return false
    }
  }, [isAdmin, user, loadAdminData])

  // Saves run one at a time, so a quick second action builds on the first instead of conflicting with it.
  const updateData = useCallback((updater: (current: MockData) => MockData) => {
    pendingSavesRef.current++
    const result = saveQueueRef.current.then(() => saveUpdate(updater)).finally(() => { pendingSavesRef.current-- })
    saveQueueRef.current = result
    return result
  }, [saveUpdate])

  const updateGuestCart = useCallback(async (action: 'add' | 'set' | 'remove', bookSlug: string, quantity?: number) => {
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action, bookSlug, ...(quantity === undefined ? {} : { quantity }) }),
      })
      if (!response.ok) throw new Error(await responseError(response))
      const result = await response.json() as { cart: GuestData['cart'] }
      setGuestData(current => ({ ...current, cart: result.cart }))
      setStorageWarning(null)
      return true
    } catch (error) {
      setStorageWarning(error instanceof Error ? error.message : 'Сагсыг шинэчилж чадсангүй.')
      return false
    }
  }, [])

  const addToCart = useCallback((bookSlug: string) => updateGuestCart('add', bookSlug), [updateGuestCart])
  const addAudioToCart = useCallback((audioBookId: string) => updateGuestCart('add', `audio:${audioBookId}`), [updateGuestCart])
  const setCartQuantity = useCallback((bookSlug: string, quantity: number) => updateGuestCart('set', bookSlug, quantity), [updateGuestCart])
  const removeFromCart = useCallback((bookSlug: string) => updateGuestCart('remove', bookSlug), [updateGuestCart])

  const reportOrderPayment = useCallback(async (orderId: string, receiptReference: string) => {
    const token = user ? await user.getIdToken() : ''
    const response = await fetch('/api/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      credentials: 'include',
      body: JSON.stringify({ orderId, receiptReference }),
    })
    if (!response.ok) throw new Error(await responseError(response))
    await refreshGuestData()
  }, [refreshGuestData, user])

  const syncQpay = useCallback(async (orderId: string) => {
    const token = user ? await user.getIdToken() : ''
    const response = await fetch('/api/payment/qpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      credentials: 'include',
      body: JSON.stringify({ orderId }),
    })
    if (!response.ok) throw new Error(await responseError(response))
    const state = await response.json() as QpayState
    if (state.settled) await refreshGuestData()
    return state
  }, [refreshGuestData, user])

  const placeOrder = useCallback(async (details: CheckoutDetails) => {
    const token = user ? await user.getIdToken() : ''
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      credentials: 'include',
      body: JSON.stringify(details),
    })
    if (!response.ok) throw new Error(await responseError(response))
    const result = await response.json() as { orderId: string; warning?: string | null }
    await refreshGuestData()
    if (result.warning) setStorageWarning(result.warning)
    return result.orderId
  }, [refreshGuestData, user])

  const data = useMemo<MockData>(() => {
    // The storefront shows an admin the same public catalog and own orders as any other shopper.
    const showAdminData = inAdmin && isAdmin && adminData !== null
    const source = showAdminData ? adminData : publicData
    return {
      ...source,
      cart: guestData.cart,
      customers: showAdminData ? source.customers : guestData.customer ? [guestData.customer] : [],
      orders: showAdminData ? source.orders : guestData.orders,
      payments: showAdminData ? source.payments : guestData.payments,
      userAccount: { mode: 'guest', customerId: guestData.customer?.id ?? '' },
    }
  }, [inAdmin, isAdmin, adminData, publicData, guestData])

  const loading = publicLoading || guestLoading || authLoading || (inAdmin && isAdmin && adminLoading)
  const adminReady = isAdmin && adminData !== null
  const dismissStorageWarning = useCallback(() => setStorageWarning(null), [])
  const value = useMemo(() => ({
    data,
    updateData,
    addToCart,
    addAudioToCart,
    setCartQuantity,
    removeFromCart,
    placeOrder,
    reportOrderPayment,
    syncQpay,
    refreshGuestData,
    loading,
    isAdmin,
    adminReady,
    storageWarning,
    dismissStorageWarning,
  }), [data, updateData, addToCart, addAudioToCart, setCartQuantity, removeFromCart, placeOrder, reportOrderPayment, syncQpay, refreshGuestData, loading, isAdmin, adminReady, storageWarning, dismissStorageWarning])

  return <MockDataContext.Provider value={value}>{children}{storageWarning && <div className="toast" role="status" aria-live="polite">{storageWarning}<button type="button" aria-label="Мэдэгдэл хаах" onClick={dismissStorageWarning}>×</button></div>}</MockDataContext.Provider>
}

export function useMockData(): MockDataContextValue {
  const value = useContext(MockDataContext)
  if (!value) throw new Error('useMockData must be used inside MockDataProvider')
  return value
}

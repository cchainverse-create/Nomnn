'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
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

type MockDataContextValue = {
  data: MockData
  updateData: (updater: (current: MockData) => MockData) => Promise<boolean>
  addToCart: (bookSlug: string) => Promise<boolean>
  setCartQuantity: (bookSlug: string, quantity: number) => Promise<boolean>
  removeFromCart: (bookSlug: string) => Promise<boolean>
  placeOrder: (details: CheckoutDetails) => Promise<string>
  loading: boolean
  isAdmin: boolean
  storageWarning: string | null
  dismissStorageWarning: () => void
}

const MockDataContext = createContext<MockDataContextValue | null>(null)

async function responseError(response: Response): Promise<string> {
  const body = await response.json() as { error?: string }
  return body.error ?? 'Firebase хүсэлтийг боловсруулахад алдаа гарлаа.'
}

export function MockDataProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading: authLoading } = useFirebaseAuth()
  const [publicData, setPublicData] = useState<MockData>(emptyStoreData)
  const [adminData, setAdminData] = useState<MockData | null>(null)
  const [guestData, setGuestData] = useState<GuestData>({ cart: [], customer: null, orders: [], payments: [] })
  const [publicLoading, setPublicLoading] = useState(true)
  const [adminLoading, setAdminLoading] = useState(false)
  const [guestLoading, setGuestLoading] = useState(true)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const adminDataRef = useRef<MockData | null>(null)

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
        setPublicData(catalog)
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
      const response = await fetch('/api/guest', { cache: 'no-store', credentials: 'include' })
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
  }, [])

  useEffect(() => {
    void refreshGuestData()
  }, [refreshGuestData])

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) {
      adminDataRef.current = null
      setAdminData(null)
      setAdminLoading(false)
      return
    }
    setAdminLoading(true)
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

  const updateData = useCallback(async (updater: (current: MockData) => MockData) => {
    const base = adminDataRef.current
    if (!isAdmin || !user || !base) {
      setStorageWarning('Firebase-д өөрчлөлт хийх админы эрх шаардлагатай.')
      return false
    }

    let optimistic: MockData
    try {
      optimistic = finalizeStoreUpdate(updater(base), user.uid)
      adminDataRef.current = optimistic
      setAdminData(optimistic)

      const token = await user.getIdToken()
      const response = await fetch('/api/admin/data', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expectedRevision: base.revision, data: optimistic }),
      })
      if (!response.ok) throw new Error(await responseError(response))
      const result = await response.json() as { data: unknown; warning?: string | null }
      const committed = parseStoredStoreData(result.data)
      if (!committed) throw new Error('Firebase хадгалсан өгөгдлийг шалгаж чадсангүй.')
      adminDataRef.current = committed
      setAdminData(committed)
      setStorageWarning(result.warning ?? null)
      return true
    } catch (error) {
      if (adminDataRef.current && adminDataRef.current.writerId === user.uid) {
        adminDataRef.current = base
        setAdminData(base)
      }
      setStorageWarning(error instanceof Error ? error.message : 'Firebase хадгалж чадсангүй.')
      if (error instanceof Error && error.message.includes('өөр хэрэглэгчээр шинэчлэгдсэн')) {
        await loadAdminData()
      }
      return false
    }
  }, [isAdmin, user, loadAdminData])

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
  const setCartQuantity = useCallback((bookSlug: string, quantity: number) => updateGuestCart('set', bookSlug, quantity), [updateGuestCart])
  const removeFromCart = useCallback((bookSlug: string) => updateGuestCart('remove', bookSlug), [updateGuestCart])

  const placeOrder = useCallback(async (details: CheckoutDetails) => {
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(details),
    })
    if (!response.ok) throw new Error(await responseError(response))
    const result = await response.json() as { orderId: string; warning?: string | null }
    await refreshGuestData()
    if (result.warning) setStorageWarning(result.warning)
    return result.orderId
  }, [refreshGuestData])

  const data = useMemo<MockData>(() => {
    const source = isAdmin && adminData ? adminData : publicData
    return {
      ...source,
      cart: guestData.cart,
      customers: isAdmin && adminData ? source.customers : guestData.customer ? [guestData.customer] : [],
      orders: isAdmin && adminData ? source.orders : guestData.orders,
      payments: isAdmin && adminData ? source.payments : guestData.payments,
      userAccount: { mode: 'guest', customerId: guestData.customer?.id ?? '' },
    }
  }, [isAdmin, adminData, publicData, guestData])

  const loading = publicLoading || guestLoading || authLoading || (isAdmin && adminLoading)
  const dismissStorageWarning = useCallback(() => setStorageWarning(null), [])
  const value = useMemo(() => ({
    data,
    updateData,
    addToCart,
    setCartQuantity,
    removeFromCart,
    placeOrder,
    loading,
    isAdmin,
    storageWarning,
    dismissStorageWarning,
  }), [data, updateData, addToCart, setCartQuantity, removeFromCart, placeOrder, loading, isAdmin, storageWarning, dismissStorageWarning])

  return <MockDataContext.Provider value={value}>{children}{storageWarning && <div className="toast" role="status" aria-live="polite">{storageWarning}<button type="button" aria-label="Мэдэгдэл хаах" onClick={dismissStorageWarning}>×</button></div>}</MockDataContext.Provider>
}

export function useMockData(): MockDataContextValue {
  const value = useContext(MockDataContext)
  if (!value) throw new Error('useMockData must be used inside MockDataProvider')
  return value
}

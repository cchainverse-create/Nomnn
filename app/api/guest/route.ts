import { getFirebaseAdminDatabase, apiErrorResponse } from '@/lib/firebase-admin'
import { parseCart } from '@/lib/cart-api'
import { emptyStoreData, parseStoredStoreData } from '@/lib/mock-data'
import { getGuestSession, guestJson } from '@/lib/guest-session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const guestSession = getGuestSession(request)
    const sessionId = guestSession.id
    const database = getFirebaseAdminDatabase()
    const [guestSnapshot, cartSnapshot, storeSnapshot] = await Promise.all([
      database.ref(`guestSessions/${sessionId}`).get(),
      database.ref(`guestCarts/${sessionId}`).get(),
      database.ref('siteData').get(),
    ])
    const data = storeSnapshot.exists() ? parseStoredStoreData(storeSnapshot.val()) : emptyStoreData
    if (!data) throw new Error('Firebase-ийн siteData бүтэц буруу байна.')
    const session = guestSnapshot.val() as { customerId?: unknown; orderIds?: unknown } | null
    const customerId = typeof session?.customerId === 'string' ? session.customerId : ''
    const orderIds = Array.isArray(session?.orderIds) ? session.orderIds.filter((id): id is string => typeof id === 'string') : []
    const orders = data.orders.filter(order => orderIds.includes(order.id))
    const orderIdSet = new Set(orders.map(order => order.id))
    const customer = data.customers.find(item => item.id === customerId) ?? null
    const payments = data.payments.filter(payment => orderIdSet.has(payment.orderId))

    return guestJson(request, {
      cart: parseCart(cartSnapshot.val()),
      customer,
      orders,
      payments,
    }, 200, guestSession)
  } catch (error) {
    return apiErrorResponse(error)
  }
}

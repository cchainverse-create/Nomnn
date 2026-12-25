import { getAuth } from 'firebase-admin/auth'
import { getFirebaseAdminApp, getFirebaseAdminDatabase, apiErrorResponse, requireSameOrigin, verifyFirebaseIdToken } from '@/lib/firebase-admin'
import { parseCart } from '@/lib/cart-api'
import { emptyStoreData, parseStoredStoreData } from '@/lib/mock-data'
import { endGuestSession, getGuestSession, guestJson } from '@/lib/guest-session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(request: Request) {
  try {
    requireSameOrigin(request)
    return endGuestSession()
  } catch (error) {
    return apiErrorResponse(error)
  }
}

export async function GET(request: Request) {
  try {
    const guestSession = getGuestSession(request)
    const sessionId = guestSession.id
    const database = await getFirebaseAdminDatabase()
    const [guestSnapshot, cartSnapshot, storeSnapshot] = await Promise.all([
      database.ref(`guestSessions/${sessionId}`).get(),
      database.ref(`guestCarts/${sessionId}`).get(),
      database.ref('siteData').get(),
    ])
    const data = storeSnapshot.exists() ? parseStoredStoreData(storeSnapshot.val()) : emptyStoreData
    if (!data) throw new Error('Firebase-ийн siteData бүтэц буруу байна.')
    const session = guestSnapshot.val() as { customerId?: unknown; orderIds?: unknown } | null
    const customerId = typeof session?.customerId === 'string' ? session.customerId : ''
    const sessionOrderIds = Array.isArray(session?.orderIds) ? session.orderIds.filter((id): id is string => typeof id === 'string') : []
    const authorization = request.headers.get('authorization')
    let accountOrderIds: string[] = []
    let customerSessionCookie = ''
    if (authorization?.startsWith('Bearer ')) {
      const identity = await verifyFirebaseIdToken(request)
      const token = authorization.slice('Bearer '.length)
      customerSessionCookie = await getAuth(getFirebaseAdminApp()).createSessionCookie(token, { expiresIn: 5 * 24 * 60 * 60 * 1000 })
      const accountRef = database.ref(`customerAccounts/${identity.uid}`)
      const accountSnapshot = await accountRef.get()
      const previous = accountSnapshot.child('orderIds').val()
      accountOrderIds = Array.isArray(previous) ? previous.filter((id): id is string => typeof id === 'string') : []
      const linkedOrderIds = [...new Set([...accountOrderIds, ...sessionOrderIds])].slice(-200)
      if (sessionOrderIds.length) await accountRef.update({ email: identity.email ?? '', orderIds: linkedOrderIds, updatedAt: new Date().toISOString() })
      accountOrderIds = linkedOrderIds
    }
    const orderIdSet = new Set([...sessionOrderIds, ...accountOrderIds])
    const orders = data.orders.filter(order => orderIdSet.has(order.id))
    const storedCustomer = data.customers.find(item => item.id === customerId) ?? orders.map(order => data.customers.find(item => item.id === order.customerId)).find(Boolean) ?? null
    // Customer records are matched by an unverified email, so return only contact details entered in this visitor's own orders.
    const latestOrder = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    const customer = storedCustomer && latestOrder ? { ...storedCustomer, name: latestOrder.delivery.recipient, phone: latestOrder.delivery.phone } : null
    const payments = data.payments.filter(payment => orderIdSet.has(payment.orderId))

    const response = guestJson(request, {
      cart: parseCart(cartSnapshot.val()),
      customer,
      orders,
      payments,
    }, 200, guestSession)
    if (customerSessionCookie) {
      const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
      response.headers.append('Set-Cookie', `nom_customer_session=${customerSessionCookie}; HttpOnly; SameSite=Lax; Path=/api/audio; Max-Age=432000${secure}`)
    }
    return response
  } catch (error) {
    return apiErrorResponse(error)
  }
}

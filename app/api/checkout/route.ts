import { getFirebaseAdminDatabase, ApiError, apiErrorResponse, requireSameOrigin } from '@/lib/firebase-admin'
import { parseCart } from '@/lib/cart-api'
import { emptyStoreData, finalizeStoreUpdate, parseStoredStoreData, placeMockOrder } from '@/lib/mock-data'
import { getGuestSession, guestJson } from '@/lib/guest-session'
import { toPublicCatalog } from '@/lib/store-server'
import { CheckoutInputSchema } from '@/lib/validation'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    const contentLength = Number(request.headers.get('content-length') ?? 0)
    if (contentLength > 32 * 1024) throw new ApiError(413, 'Хүсэлтийн хэмжээ хэтэрсэн байна.')

    let input: unknown
    try {
      input = await request.json()
    } catch {
      throw new ApiError(400, 'Захиалгын мэдээлэл буруу байна.')
    }
    const details = CheckoutInputSchema.safeParse(input)
    if (!details.success) throw new ApiError(400, details.error.issues[0]?.message ?? 'Захиалгын мэдээллийг шалгана уу.')

    const guestSession = getGuestSession(request)
    const database = getFirebaseAdminDatabase()
    const cartSnapshot = await database.ref(`guestCarts/${guestSession.id}`).get()
    const cart = parseCart(cartSnapshot.val())
    if (!cart.length) throw new ApiError(400, 'Сагсанд захиалах ном алга.')

    let transactionFailure: 'invalid' | 'checkout' | null = null
    let checkoutError = ''
    let orderId = ''
    let customerId = ''
    const result = await database.ref('siteData').transaction(current => {
      transactionFailure = null
      checkoutError = ''
      orderId = ''
      customerId = ''
      const currentData = current === null ? emptyStoreData : parseStoredStoreData(current)
      if (!currentData) {
        transactionFailure = 'invalid'
        return
      }
      try {
        const next = placeMockOrder({ ...currentData, cart }, details.data)
        orderId = next.orders[0].id
        customerId = next.orders[0].customerId
        return finalizeStoreUpdate({
          ...next,
          cart: [],
          userAccount: { mode: 'guest', customerId: '' },
        }, 'guest-checkout')
      } catch (error) {
        transactionFailure = 'checkout'
        checkoutError = error instanceof Error ? error.message : 'Захиалгыг үүсгэж чадсангүй.'
        return
      }
    }, undefined, false)

    if (!result.committed || !orderId || !customerId) {
      if (transactionFailure === 'invalid') throw new ApiError(500, 'Firebase-ийн siteData бүтэц буруу байна.')
      if (transactionFailure === 'checkout') throw new ApiError(400, checkoutError)
      throw new ApiError(409, 'Захиалгыг баталгаажуулж чадсангүй. Дахин шалгана уу.')
    }

    const committed = parseStoredStoreData(result.snapshot.val())
    if (!committed) throw new ApiError(500, 'Хадгалсан захиалгыг шалгаж чадсангүй.')
    let warning = ''
    try {
      await database.ref('publicCatalog').set(toPublicCatalog(committed))
    } catch (error) {
      console.error('Public catalog sync failed after checkout:', error)
      warning = 'Захиалга хадгалагдсан боловч нийтийн үлдэгдлийг шинэчилж чадсангүй.'
    }

    const sessionRef = database.ref(`guestSessions/${guestSession.id}`)
    try {
      const sessionUpdate = await sessionRef.transaction(current => {
        const existing = current && typeof current === 'object' ? current as { orderIds?: unknown } : {}
        const orderIds = Array.isArray(existing.orderIds) ? existing.orderIds.filter((id): id is string => typeof id === 'string') : []
        return {
          customerId,
          orderIds: [orderId, ...orderIds.filter(id => id !== orderId)].slice(0, 100),
          updatedAt: new Date().toISOString(),
        }
      }, undefined, false)
      if (!sessionUpdate.committed) {
        warning = [warning, 'Захиалга хадгалагдсан боловч энэ session-тэй холбож чадсангүй.'].filter(Boolean).join(' ')
      } else {
        await database.ref(`guestCarts/${guestSession.id}`).remove()
      }
    } catch (error) {
      console.error('Guest session sync failed after checkout:', error)
      warning = [warning, 'Захиалга хадгалагдсан боловч session мэдээллийг шинэчилж чадсангүй.'].filter(Boolean).join(' ')
    }

    return guestJson(request, { orderId, warning: warning || null }, 200, guestSession)
  } catch (error) {
    if (error instanceof ApiError) return guestJson(request, { error: error.message }, error.status)
    return apiErrorResponse(error)
  }
}

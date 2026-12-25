import { getFirebaseAdminDatabase, ApiError, apiErrorResponse, requireSameOrigin } from '@/lib/firebase-admin'
import { parseCart } from '@/lib/cart-api'
import { addBookToCart, emptyStoreData, parseStoredStoreData, removeCartItem, setCartQuantity } from '@/lib/mock-data'
import { getGuestSession, guestJson } from '@/lib/guest-session'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new ApiError(400, 'Сагсны хүсэлт буруу байна.')
    }
    if (!body || typeof body !== 'object' || !('action' in body) || typeof body.action !== 'string') {
      throw new ApiError(400, 'Сагсны үйлдэл буруу байна.')
    }
    const action = body.action
    const bookSlug = 'bookSlug' in body && typeof body.bookSlug === 'string' ? body.bookSlug : ''
    const quantity = 'quantity' in body && typeof body.quantity === 'number' ? body.quantity : 0
    if (!['add', 'set', 'remove'].includes(action) || !bookSlug || (action === 'set' && (!Number.isInteger(quantity) || quantity < 1))) {
      throw new ApiError(400, 'Сагсны мэдээллийг шалгана уу.')
    }

    const database = await getFirebaseAdminDatabase()
    const catalogSnapshot = await database.ref('publicCatalog').get()
    const catalog = catalogSnapshot.exists() ? parseStoredStoreData(catalogSnapshot.val()) : emptyStoreData
    if (!catalog) throw new ApiError(500, 'Нийтийн каталогийн бүтэц буруу байна.')

    const guestSession = getGuestSession(request)
    const sessionId = guestSession.id
    let operationError = ''
    const result = await database.ref(`guestCarts/${sessionId}`).transaction(current => {
      operationError = ''
      const currentData = { ...catalog, cart: parseCart(current) }
      try {
        const next = action === 'add'
          ? addBookToCart(currentData, bookSlug)
          : action === 'set'
            ? setCartQuantity(currentData, bookSlug, quantity)
            : removeCartItem(currentData, bookSlug)
        return next.cart
      } catch (error) {
        operationError = error instanceof Error ? error.message : 'Сагсыг шинэчилж чадсангүй.'
        return
      }
    }, undefined, false)

    if (!result.committed) throw new ApiError(operationError ? 400 : 409, operationError || 'Сагсны өөрчлөлтийг баталгаажуулж чадсангүй.')
    return guestJson(request, { cart: parseCart(result.snapshot.val()) }, 200, guestSession)
  } catch (error) {
    if (error instanceof ApiError) {
      return guestJson(request, { error: error.message }, error.status)
    }
    return apiErrorResponse(error)
  }
}

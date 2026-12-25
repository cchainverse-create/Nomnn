import { getAuth } from 'firebase-admin/auth'
import { getFirebaseAdminApp, getFirebaseAdminDatabase, ApiError, apiErrorResponse, verifyFirebaseIdToken } from '@/lib/firebase-admin'
import { emptyStoreData, parseStoredStoreData } from '@/lib/mock-data'
import { getGuestSession } from '@/lib/guest-session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_CHUNK = 4 * 1024 * 1024

/** Serves long audio in short responses, because one function call cannot stay open for a whole book. */
function limitRange(range: string | null): string | null {
  const match = range?.match(/^bytes=(\d+)-(\d*)$/)
  if (!match) return range
  const start = Number(match[1])
  const end = match[2] ? Math.min(Number(match[2]), start + MAX_CHUNK - 1) : start + MAX_CHUNK - 1
  return `bytes=${start}-${end}`
}

function isAllowedMediaUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['res.cloudinary.com', 'firebasestorage.googleapis.com', 'storage.googleapis.com'].includes(url.hostname)
  } catch {
    return false
  }
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const audioId = decodeURIComponent(params.id)
    if (!audioId || audioId.length > 180) throw new ApiError(400, 'Аудио номын дугаар буруу байна.')
    const database = await getFirebaseAdminDatabase()
    const session = getGuestSession(request)
    const [sessionSnapshot, storeSnapshot] = await Promise.all([
      database.ref(`guestSessions/${session.id}`).get(),
      database.ref('siteData').get(),
    ])
    const store = storeSnapshot.exists() ? parseStoredStoreData(storeSnapshot.val()) : emptyStoreData
    if (!store) throw new ApiError(500, 'Дэлгүүрийн мэдээлэл уншигдсангүй.')

    const sessionData = sessionSnapshot.val() as { orderIds?: unknown } | null
    const sessionOrderIds = Array.isArray(sessionData?.orderIds) ? sessionData.orderIds.filter((id): id is string => typeof id === 'string') : []
    const audioCookie = (request.headers.get('cookie') ?? '').split(';').map(part => part.trim()).find(part => part.startsWith('nom_customer_session='))?.slice('nom_customer_session='.length)
    const authorization = request.headers.get('authorization')
    let accountOrderIds: string[] = []
    if (authorization?.startsWith('Bearer ')) {
      const user = await verifyFirebaseIdToken(new Request(request.url, { headers: { Authorization: authorization } }))
      const accountSnapshot = await database.ref(`customerAccounts/${user.uid}/orderIds`).get()
      const value = accountSnapshot.val()
      accountOrderIds = Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
    } else if (audioCookie) {
      // An expired account cookie must not block audio bought in this guest session.
      const user = await getAuth(getFirebaseAdminApp()).verifySessionCookie(audioCookie, true).catch(() => null)
      const value = user ? (await database.ref(`customerAccounts/${user.uid}/orderIds`).get()).val() : null
      accountOrderIds = Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
    }

    const entitledOrderIds = new Set([...sessionOrderIds, ...accountOrderIds])
    const paidOrderIds = new Set(store.payments.filter(payment => payment.status === 'paid' && entitledOrderIds.has(payment.orderId)).map(payment => payment.orderId))
    const audio = store.audioBooks.find(item => item.id === audioId && item.status === 'published')
    if (!audio?.file?.url) throw new ApiError(404, 'Аудио файл олдсонгүй.')
    const entitled = store.orders.some(order => paidOrderIds.has(order.id) && order.items.some(line => line.bookSlug === `audio:${audio.id}`))
    if (!entitled) throw new ApiError(403, 'Энэ аудио номыг сонсохын тулд эхлээд худалдан авна уу.')
    if (!isAllowedMediaUrl(audio.file.url)) throw new ApiError(502, 'Аудио файлын хадгалалтын хаяг зөвшөөрөгдөөгүй байна.')

    const range = limitRange(request.headers.get('range'))
    const upstream = await fetch(audio.file.url, { headers: range ? { Range: range } : undefined, cache: 'no-store' })
    if (!upstream.ok && upstream.status !== 206) throw new ApiError(502, 'Аудио файлыг ачаалж чадсангүй.')
    const headers = new Headers({
      'Cache-Control': 'private, no-store',
      'Content-Type': upstream.headers.get('content-type') ?? audio.file.type,
      'Accept-Ranges': upstream.headers.get('accept-ranges') ?? 'bytes',
      'X-Content-Type-Options': 'nosniff',
    })
    for (const header of ['content-length', 'content-range']) {
      const value = upstream.headers.get(header)
      if (value) headers.set(header, value)
    }
    return new Response(upstream.body, { status: upstream.status, headers })
  } catch (error) {
    return apiErrorResponse(error)
  }
}

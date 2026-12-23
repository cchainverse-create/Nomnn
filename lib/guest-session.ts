import { randomUUID } from 'node:crypto'

const SESSION_COOKIE = 'nom_guest'
const SESSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function getGuestSession(request: Request) {
  const cookies = request.headers.get('cookie') ?? ''
  const value = cookies.split(';').map(part => part.trim()).find(part => part.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1)
  if (value && SESSION_ID_PATTERN.test(value)) return { id: value, isNew: false }
  return { id: randomUUID(), isNew: true }
}

export function guestJson(request: Request, body: unknown, status = 200, session = getGuestSession(request)): Response {
  const response = Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
  if (session.isNew) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    response.headers.append('Set-Cookie', `${SESSION_COOKIE}=${session.id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000${secure}`)
  }
  return response
}


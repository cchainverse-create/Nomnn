/** Returns how many milliseconds must be added to this computer's clock to get the real time. */
export async function measureClockOffset(now = Date.now) {
  const response = await fetch('https://www.googleapis.com/generate_204', {
    method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(5000),
  })
  const serverTime = Date.parse(response.headers.get('date') ?? '')
  if (!Number.isFinite(serverTime)) throw new Error('No Date header')
  const offset = serverTime - now()
  // The header has one-second precision, so small differences are noise.
  return Math.abs(offset) < 30_000 ? 0 : offset
}

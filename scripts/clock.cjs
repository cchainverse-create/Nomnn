// Preloaded by scripts/serve.mjs only when this computer's clock is wrong.
// Google refuses requests signed with the wrong time, so the server process uses the corrected time.
// The system clock itself is never changed.
const RealDate = Date
const realNow = RealDate.now.bind(RealDate)
let offset = Number(process.env.NOM_CLOCK_OFFSET_MS) || 0

globalThis.Date = class Date extends RealDate {
  constructor(...args) {
    if (args.length) super(...args)
    else super(realNow() + offset)
  }
  static now() {
    return realNow() + offset
  }
}

// Measure again regularly, so that fixing the system clock while the server runs is picked up.
setInterval(async () => {
  try {
    const { measureClockOffset } = await import('./clock-offset.mjs')
    offset = await measureClockOffset(realNow)
  } catch {
    // Offline: keep the last measured offset.
  }
}, 60_000).unref()

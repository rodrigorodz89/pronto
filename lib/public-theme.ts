/**
 * Helpers for the public booking page (fork Duollab, dark redesign inspired by
 * BarberLab — see NOTICE). Pure functions, safe on server and client.
 */

const DEFAULT_ACCENT = '#22C55E'
// The original Pronto default brand colour: a near-black meant for a light page.
const LEGACY_DEFAULT_BRAND = '#2d2926'

function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/**
 * Accent colour for the dark page: the business's brand colour when it reads
 * on a dark background, otherwise a green default. `onAccent` is whichever of
 * near-black / white contrasts better with the accent.
 */
export function accentColors(brand: string | null | undefined): { accent: string; onAccent: string } {
  let accent = DEFAULT_ACCENT
  const rgb = brand ? parseHex(brand) : null
  if (rgb && brand!.trim().toLowerCase() !== LEGACY_DEFAULT_BRAND && luminance(rgb) >= 0.08) {
    accent = '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('')
  }
  const L = luminance(parseHex(accent)!)
  const contrastDark = (L + 0.05) / (luminance([11, 12, 14]) + 0.05)
  const contrastWhite = 1.05 / (L + 0.05)
  return { accent, onAccent: contrastDark >= contrastWhite ? '#0B0C0E' : '#FFFFFF' }
}

/** Current local date (YYYY-MM-DD), weekday (0 = Sunday) and minutes since midnight in a timezone. */
export function zonedNow(timezone: string | null | undefined, now: Date = new Date()) {
  const tz = timezone || 'UTC'
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(now)
  } catch {
    return zonedNow('UTC', now)
  }
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0'
  const iso = `${get('year')}-${get('month')}-${get('day')}`
  return { iso, dow: dowOfIso(iso), minutes: (parseInt(get('hour')) % 24) * 60 + parseInt(get('minute')) }
}

/** Weekday (0 = Sunday) of a YYYY-MM-DD date, independent of the runtime timezone. */
export function dowOfIso(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/** YYYY-MM-DD plus n days. */
export function addDaysIso(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** "HH:MM[:SS]" → minutes since midnight. */
export function hhmmToMin(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** wa.me number: digits only; Brazilian numbers without country code get 55. */
export function whatsappNumber(phone: string, currency: string): string {
  const digits = phone.replace(/\D/g, '')
  if (currency === 'BRL' && (digits.length === 10 || digits.length === 11)) return '55' + digits
  return digits
}

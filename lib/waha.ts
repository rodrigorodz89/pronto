/**
 * WhatsApp through WAHA (fork Duollab). Server-only.
 *
 * Each barbershop connects its own number as one WAHA session on the Duollab
 * WAHA server (WAHA_URL / WAHA_API_KEY). The Meta Cloud API path in
 * lib/whatsapp.ts stays as a fallback for businesses that already had it.
 *
 * ⚠️ The session name is DERIVED from the business id and never stored in the
 * database: owners can update their own businesses row, so a stored name
 * could be pointed at another barbershop's session (its number).
 *
 * Calls and gotchas follow what was proven in the Ultra Gestor (27/11/2026):
 * - QR: GET /api/<s>/auth/qr?format=image; code: POST /api/<s>/auth/request-code.
 *   Both exist only in SCAN_QR_CODE; a freshly started session goes through
 *   STARTING first.
 * - 9th digit / @lid: ask check-exists first and prefer `pn` over `chatId`.
 * - Clients must never see the vendor name: errors shown in the UI are ours.
 */

export type WaState = 'connected' | 'connecting' | 'disconnected'

export function wahaConfigured(): boolean {
  return !!(process.env.WAHA_URL && process.env.WAHA_API_KEY)
}

/** "barbearia_" + the business uuid without dashes (WAHA allows letters, digits, _ and -). */
export function sessionNameFor(businessId: string): string {
  return 'barbearia_' + businessId.replace(/[^0-9a-f]/gi, '').toLowerCase()
}

const STATE: Record<string, WaState> = {
  WORKING: 'connected',
  SCAN_QR_CODE: 'connecting',
  STARTING: 'connecting',
  STOPPED: 'disconnected',
  FAILED: 'disconnected',
}

export interface WahaSession {
  name: string
  status: string
  me?: { id?: string; pushName?: string } | null
  config?: Record<string, unknown>
}

class WahaError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

async function waha<T = unknown>(path: string, init: RequestInit = {}, accept: number[] = []): Promise<{ status: number; data: T }> {
  if (!wahaConfigured()) throw new WahaError(0, 'WAHA not configured (WAHA_URL / WAHA_API_KEY)')
  const res = await fetch(process.env.WAHA_URL!.replace(/\/+$/, '') + path, {
    ...init,
    headers: {
      'X-Api-Key': process.env.WAHA_API_KEY!,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20_000),
    cache: 'no-store',
  })
  const text = await res.text()
  let data: unknown = null
  try { data = text ? JSON.parse(text) : null } catch { data = { message: text } }
  if (!res.ok && !accept.includes(res.status)) {
    const d = data as { message?: unknown; error?: unknown } | null
    const m = d?.message ?? d?.error ?? text
    throw new WahaError(res.status, `WAHA ${res.status}: ${String(typeof m === 'object' ? JSON.stringify(m) : m).slice(0, 250)}`)
  }
  return { status: res.status, data: data as T }
}

const enc = encodeURIComponent

/** The session as WAHA sees it, or null if it was never created. */
export async function getSession(name: string): Promise<WahaSession | null> {
  const r = await waha<WahaSession>(`/api/sessions/${enc(name)}`, {}, [404])
  return r.status === 404 ? null : r.data
}

export function stateOf(s: WahaSession | null): WaState {
  return s ? (STATE[s.status] ?? 'disconnected') : 'disconnected'
}

/** Phone number of the connected account ("5511999998888"), if any. */
export function phoneOf(s: WahaSession | null): string | null {
  const id = s?.me?.id
  return id ? String(id).split('@')[0].split(':')[0] : null
}

function sessionConfig(deviceName: string) {
  // Groups, status, channels and broadcast lists are never needed for booking messages.
  return {
    ignore: { groups: true, status: true, channels: true, broadcast: true },
    client: { deviceName: deviceName.slice(0, 40) || 'Agenda', browserName: 'Chrome' },
  }
}

/** Creates the session if missing and makes sure it is started. */
export async function ensureSession(name: string, deviceName: string): Promise<WahaSession | null> {
  let s = await getSession(name)
  if (!s) {
    // 409/422: another tab created it in the same second — that's success.
    await waha('/api/sessions', { method: 'POST', body: JSON.stringify({ name, start: true, config: sessionConfig(deviceName) }) }, [409, 422])
    s = await getSession(name)
  }
  if (s && (s.status === 'STOPPED' || s.status === 'FAILED')) {
    await waha(`/api/sessions/${enc(name)}/${s.status === 'FAILED' ? 'restart' : 'start'}`, { method: 'POST' }, [422])
    s = await getSession(name)
  }
  return s
}

/**
 * Starts pairing. With `phone` returns the 8-character code typed on the phone
 * (Linked devices › Link with phone number); without it, the QR as a data URL.
 */
export async function startPairing(name: string, deviceName: string, phone?: string | null):
  Promise<{ state: WaState; qr?: string | null; code?: string | null; phone?: string | null }> {
  let s = await ensureSession(name, deviceName)
  for (let i = 0; i < 10 && s && s.status === 'STARTING'; i++) {
    await new Promise((ok) => setTimeout(ok, 1000))
    s = await getSession(name)
  }
  if (s?.status === 'WORKING') return { state: 'connected', phone: phoneOf(s) }
  if (s?.status !== 'SCAN_QR_CODE') return { state: stateOf(s) }

  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits) {
    const { data } = await waha<{ code?: string; pairingCode?: string }>(
      `/api/${enc(name)}/auth/request-code`, { method: 'POST', body: JSON.stringify({ phoneNumber: digits }) })
    const code = data?.code ?? data?.pairingCode
    return { state: 'connecting', code: code ? String(code).replace(/-/g, '').replace(/^(.{4})(.{4})$/, '$1-$2') : null }
  }
  const { data } = await waha<{ data?: string; mimetype?: string }>(`/api/${enc(name)}/auth/qr?format=image`)
  const b64 = data?.data
  return {
    state: 'connecting',
    qr: b64 ? (b64.startsWith('data:') ? b64 : `data:${data?.mimetype ?? 'image/png'};base64,${b64}`) : null,
  }
}

/** Logs the number out and deletes the session (frees the slot on the server). */
export async function disconnectSession(name: string): Promise<void> {
  await waha(`/api/sessions/${enc(name)}/logout`, { method: 'POST' }, [404, 422])
  await waha(`/api/sessions/${enc(name)}`, { method: 'DELETE' }, [404])
}

export type SendResult = { ok: true } | { ok: false; reason: 'not_connected' | 'no_whatsapp' | 'no_phone' | 'error'; detail?: string }

/** Sends a text from the session. `digits` = full international number, digits only. */
export async function sendText(name: string, digits: string, text: string): Promise<SendResult> {
  if (!digits) return { ok: false, reason: 'no_phone' }
  try {
    let chatId = `${digits}@c.us`
    try {
      const { data: ex } = await waha<{ numberExists?: boolean; chatId?: string; pn?: string }>(
        `/api/contacts/check-exists?phone=${digits}&session=${enc(name)}`)
      if (ex?.numberExists === false) return { ok: false, reason: 'no_whatsapp' }
      if (ex?.pn || ex?.chatId) chatId = (ex.pn || ex.chatId)!
    } catch (e) {
      if (e instanceof WahaError && (e.status === 404 || e.status === 422)) return { ok: false, reason: 'not_connected' }
      /* otherwise try the number as it is */
    }
    await waha('/api/sendText', { method: 'POST', body: JSON.stringify({ session: name, chatId, text, linkPreview: true }) })
    return { ok: true }
  } catch (e) {
    if (e instanceof WahaError && (e.status === 404 || e.status === 422)) return { ok: false, reason: 'not_connected' }
    return { ok: false, reason: 'error', detail: e instanceof Error ? e.message : String(e) }
  }
}

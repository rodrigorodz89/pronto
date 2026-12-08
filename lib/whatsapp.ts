/**
 * lib/whatsapp.ts — sends a WhatsApp message on behalf of a business.
 *
 * Fork Duollab: the business's own number connected through WAHA comes first
 * (lib/waha.ts). The original Meta WhatsApp Cloud API path stays as a fallback
 * for businesses that saved Meta credentials (and the META_WHATSAPP_* env).
 * Message texts live in lib/wa-messages.ts, in the business's language.
 */

import { sendText, sessionNameFor, getSession, wahaConfigured } from '@/lib/waha'
import { whatsappNumber } from '@/lib/public-theme'

const META_BASE = 'https://graph.facebook.com/v20.0'

export interface WaBusiness {
  id: string
  currency?: string | null
  meta_whatsapp_phone_number_id?: string | null
  meta_whatsapp_access_token?: string | null
}

export type WaSendResult =
  | { ok: true; via: 'waha' | 'meta' }
  | { ok: false; reason: 'not_connected' | 'no_whatsapp' | 'no_phone' | 'error'; detail?: string }

/** Digits with country code: Brazilian numbers typed without 55 get it. */
export function recipientDigits(phone: string | null | undefined, currency?: string | null): string {
  if (!phone) return ''
  return whatsappNumber(phone, currency ?? 'BRL')
}

// One status lookup per business per minute, not one per message.
const sessionCache = new Map<string, { connected: boolean; at: number }>()

async function wahaConnected(businessId: string): Promise<boolean> {
  if (!wahaConfigured()) return false
  const hit = sessionCache.get(businessId)
  if (hit && Date.now() - hit.at < 60_000) return hit.connected
  let connected = false
  try {
    connected = (await getSession(sessionNameFor(businessId)))?.status === 'WORKING'
  } catch (err) {
    console.error('[whatsapp] session status error:', err instanceof Error ? err.message : err)
  }
  sessionCache.set(businessId, { connected, at: Date.now() })
  return connected
}

/** Drops the cached status after connecting or disconnecting. */
export function forgetWhatsAppSession(businessId: string) {
  sessionCache.delete(businessId)
}

async function sendViaMeta(digits: string, message: string, phoneNumberId: string, accessToken: string): Promise<WaSendResult> {
  try {
    const res = await fetch(`${META_BASE}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ messaging_product: 'whatsapp', to: digits, type: 'text', text: { body: message } }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      console.error('[whatsapp] meta send error:', json?.error?.message ?? json)
      return { ok: false, reason: 'error', detail: json?.error?.message }
    }
    return { ok: true, via: 'meta' }
  } catch (err) {
    console.error('[whatsapp] meta send exception:', err)
    return { ok: false, reason: 'error' }
  }
}

/**
 * Sends `message` to `to` from the business's WhatsApp. Never throws: failures
 * are logged and returned, so one undelivered message doesn't stop the other
 * channels (email, Telegram, Viber) of the same notification.
 */
export async function sendWhatsAppMessage(
  biz: WaBusiness | null | undefined,
  to: string | null | undefined,
  message: string,
): Promise<WaSendResult> {
  if (!biz) return { ok: false, reason: 'not_connected' }
  const digits = recipientDigits(to, biz.currency)
  if (!digits) return { ok: false, reason: 'no_phone' }

  if (await wahaConnected(biz.id)) {
    const r = await sendText(sessionNameFor(biz.id), digits, message)
    if (!r.ok) {
      if (r.reason === 'not_connected') sessionCache.delete(biz.id)
      console.error('[whatsapp] send failed:', r.reason, r.detail ?? '')
      return r
    }
    return { ok: true, via: 'waha' }
  }

  const phoneNumberId = biz.meta_whatsapp_phone_number_id ?? process.env.META_WHATSAPP_PHONE_NUMBER_ID
  const accessToken = biz.meta_whatsapp_access_token ?? process.env.META_WHATSAPP_ACCESS_TOKEN
  if (phoneNumberId && accessToken) return sendViaMeta(digits, message, phoneNumberId, accessToken)

  return { ok: false, reason: 'not_connected' }
}

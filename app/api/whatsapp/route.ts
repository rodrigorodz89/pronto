import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getBusinessForOwner } from '@/lib/business'
import {
  wahaConfigured, sessionNameFor, getSession, stateOf, phoneOf,
  startPairing, disconnectSession, sendText,
} from '@/lib/waha'
import { recipientDigits, forgetWhatsAppSession } from '@/lib/whatsapp'
import { waLang, waTest } from '@/lib/wa-messages'

// The barbershop's own WhatsApp number (fork Duollab), connected as a WAHA
// session named after the business id (see lib/waha.ts for why it isn't stored).
// Owner only. Errors are returned as codes; the screen shows our own texts and
// never the vendor's (clients must not see which gateway is behind it).

type Code = 'unauthorized' | 'not_found' | 'not_configured' | 'not_allowed' | 'not_connected' | 'no_whatsapp' | 'bad_request' | 'error'
const fail = (code: Code, status: number) => NextResponse.json({ error: code }, { status })

// Optional guard for open installs (a public demo, for example): when
// WHATSAPP_CONNECT_ALLOWLIST lists business ids, only those can pair a number.
// Empty or unset = every barbershop can connect its own WhatsApp.
function mayConnect(businessId: string) {
  const list = (process.env.WHATSAPP_CONNECT_ALLOWLIST ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  return list.length === 0 || list.includes(businessId)
}

async function ownerBusiness() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return getBusinessForOwner(user.id)
}

// ── GET — status (and a fresh QR while pairing, with ?qr=1) ──────────────────
export async function GET(req: NextRequest) {
  const biz = await ownerBusiness()
  if (!biz) return fail('unauthorized', 401)
  if (!wahaConfigured()) return NextResponse.json({ configured: false, state: 'disconnected' })
  try {
    const name = sessionNameFor(biz.id)
    const s = await getSession(name)
    const state = stateOf(s)
    let qr: string | null = null
    if (s?.status === 'SCAN_QR_CODE' && req.nextUrl.searchParams.get('qr') === '1') {
      qr = (await startPairing(name, biz.name)).qr ?? null
    }
    return NextResponse.json({ configured: true, state, phone: state === 'connected' ? phoneOf(s) : null, qr })
  } catch (err) {
    console.error('[api/whatsapp] status error:', err instanceof Error ? err.message : err)
    return fail('error', 502)
  }
}

// ── POST — { action: 'connect', phone? } | { action: 'disconnect' } | { action: 'test' } ──
export async function POST(req: NextRequest) {
  const biz = await ownerBusiness()
  if (!biz) return fail('unauthorized', 401)
  if (!wahaConfigured()) return fail('not_configured', 503)

  const body = await req.json().catch(() => null) as { action?: string; phone?: string } | null
  const name = sessionNameFor(biz.id)

  try {
    switch (body?.action) {
      case 'connect': {
        if (!mayConnect(biz.id)) return fail('not_allowed', 403)
        const phone = body.phone ? recipientDigits(body.phone, biz.currency) : null
        if (body.phone && (!phone || phone.length < 10 || phone.length > 15)) return fail('bad_request', 400)
        const r = await startPairing(name, biz.name, phone)
        forgetWhatsAppSession(biz.id)
        return NextResponse.json(r)
      }
      case 'disconnect': {
        await disconnectSession(name)
        forgetWhatsAppSession(biz.id)
        return NextResponse.json({ state: 'disconnected' })
      }
      case 'test': {
        const s = await getSession(name)
        if (s?.status !== 'WORKING') return fail('not_connected', 409)
        // The owner's alert number if set, otherwise the connected number itself.
        const to = recipientDigits(biz.owner_whatsapp, biz.currency) || phoneOf(s) || ''
        const r = await sendText(name, to, waTest(waLang(biz.notification_language), biz.name))
        if (!r.ok) {
          if (r.reason !== 'error') return fail(r.reason === 'no_phone' ? 'bad_request' : r.reason, 409)
          console.error('[api/whatsapp] test send error:', r.detail)
          return fail('error', 502)
        }
        return NextResponse.json({ ok: true, to })
      }
      default:
        return fail('bad_request', 400)
    }
  } catch (err) {
    console.error('[api/whatsapp] error:', err instanceof Error ? err.message : err)
    return fail('error', 502)
  }
}

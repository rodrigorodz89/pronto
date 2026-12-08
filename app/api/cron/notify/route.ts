/**
 * GET /api/cron/notify?secret=YOUR_SECRET
 *
 * Запускать каждый час через внешний планировщик (cron-job.org, Vercel Cron и т.д.)
 *
 * Что делает каждый запуск:
 *  1. 24h reminders — appointments starting in 23-25h
 *  2. 1h  reminders — appointments starting in 55-65min
 *  3. Thank-you     — appointments completed in the last 2h
 *  4. Re-activation — clients with last_visit_at exactly 30 days ago
 *  5. Birthday      — clients whose birthday is today
 *  6. Club charge   — monthly fee of the subscription club on the due date (fork Duollab)
 *
 * Каждое событие отправляется через все доступные каналы:
 *  - Email     → клиенту
 *  - WhatsApp  → client (whatsapp_number, else phone) from the business's own number via WAHA (fork Duollab)
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  sendReminder,
  sendThankYou,
  sendReactivation,
  sendBirthday,
  formatEmailDate,
  formatEmailTime,
} from '@/lib/email'
import { sendWhatsAppMessage } from '@/lib/whatsapp'
import { waLang, waReminder, waThankYou, waReactivation, waBirthday } from '@/lib/wa-messages'
import { sendSubscriptionCharge } from '@/lib/subscription-charge'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
/** Days after the due date before an unpaid club subscription becomes 'overdue'. */
const CLUB_GRACE_DAYS = 3

export async function GET(req: NextRequest) {
  // Принимаем секрет только через заголовок Authorization: Bearer {secret}
  // Query-параметр ?secret= намеренно убран — он виден в логах серверов и прокси.
  // Используйте pg_cron или cron-job.org с заголовком Authorization.
  const authHeader = req.headers.get('authorization') ?? ''
  const secret = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null

  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  // Service role — cron запускается без сессии пользователя, RLS должен быть обойдён
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const now = new Date()
  const results: string[] = []
  const debug: Record<string, unknown> = { now: now.toISOString() }

  // ── helper: dedup через notification_log ────────────────────────────────────
  async function logged(businessId: string, refId: string, type: string): Promise<boolean> {
    const { error } = await supabase.from('notification_log').insert({
      business_id: businessId,
      ref_id: refId,
      type,
      channel: 'email',
    })
    return !error
  }

  // ── 1. 24h reminders ────────────────────────────────────────────────────────
  const from24 = new Date(now.getTime() + 23 * 3600_000).toISOString()
  const to24   = new Date(now.getTime() + 25 * 3600_000).toISOString()
  debug.window_24h = { from: from24, to: to24 }

  const { data: appts24, error: err24 } = await supabase
    .from('appointments')
    .select('id, starts_at, business_id, services(name), employees(name), clients(name, email, phone, whatsapp_number, viber_user_id, telegram_id)')
    .gte('starts_at', from24)
    .lte('starts_at', to24)
    .eq('status', 'confirmed')
  debug.appts24 = { count: appts24?.length ?? 0, error: err24?.message ?? null }

  for (const a of appts24 ?? []) {
    const client = a.clients as unknown as { name: string; email: string | null; phone: string | null; whatsapp_number: string | null; viber_user_id: string | null; telegram_id: string | null } | null
    // Skip without logging if client has no contact channels at all.
    // This prevents burning a notification_log entry for a booking that can never
    // be delivered — which would permanently block retries once contact info is added.
    if (!client?.telegram_id && !client?.email && !client?.viber_user_id && !client?.whatsapp_number && !client?.phone) continue
    if (!await logged(a.business_id, a.id, 'reminder_24h')) continue

    const { data: biz } = await supabase
      .from('businesses')
      .select('id, currency, notification_language, name, address, timezone, telegram_bot_token, telegram_chat_id, viber_bot_token, viber_chat_id, meta_whatsapp_phone_number_id, meta_whatsapp_access_token')
      .eq('id', a.business_id).single()

    const service  = a.services  as unknown as { name: string } | null
    const employee = a.employees as unknown as { name: string } | null
    const tz = biz?.timezone ?? 'UTC'
    const date = formatEmailDate(a.starts_at, tz, biz?.notification_language)
    const time = formatEmailTime(a.starts_at, tz, biz?.notification_language)

    // WhatsApp → client (whatsapp_number, else phone)
    if (client && (client.whatsapp_number || client.phone)) {
      await sendWhatsAppMessage(biz, client.whatsapp_number || client.phone,
        waReminder(waLang(biz?.notification_language), {
          clientName: client.name, serviceName: service?.name ?? '—', businessName: biz?.name ?? '',
          startsAt: a.starts_at, timezone: tz, employeeName: employee?.name, address: biz?.address,
        })
      )
    }
    // Email → клиенту
    if (client?.email) {
      try {
        await sendReminder({
          lang: biz?.notification_language,
          to: client.email, clientName: client.name,
          businessName: biz?.name ?? '', serviceName: service?.name ?? '—',
          date, time,
          employeeName: employee?.name ?? undefined,
          address: biz?.address ?? undefined,
        })
      } catch (err) {
        console.error('[cron/notify] sendReminder 24h error:', err)
      }
    }
    results.push(`reminder_24h:${a.id}`)
  }

  // ── 2. 1h reminders ─────────────────────────────────────────────────────────
  const from1h = new Date(now.getTime() + 45 * 60_000).toISOString()
  const to1h   = new Date(now.getTime() + 75 * 60_000).toISOString()
  debug.window_1h = { from: from1h, to: to1h }

  const { data: appts1h, error: err1h } = await supabase
    .from('appointments')
    .select('id, starts_at, business_id, services(name), employees(name), clients(name, email, phone, whatsapp_number, viber_user_id, telegram_id)')
    .gte('starts_at', from1h)
    .lte('starts_at', to1h)
    .eq('status', 'confirmed')
  debug.appts1h = { count: appts1h?.length ?? 0, error: err1h?.message ?? null }

  for (const a of appts1h ?? []) {
    const client = a.clients as unknown as { name: string; email: string | null; phone: string | null; whatsapp_number: string | null; viber_user_id: string | null; telegram_id: string | null } | null
    // Skip without logging if client has no contact channels at all.
    // This prevents burning a notification_log entry for a booking that can never
    // be delivered — which would permanently block retries once contact info is added.
    if (!client?.telegram_id && !client?.email && !client?.viber_user_id && !client?.whatsapp_number && !client?.phone) continue
    if (!await logged(a.business_id, a.id, 'reminder_1h')) continue

    const { data: biz } = await supabase
      .from('businesses')
      .select('id, currency, notification_language, name, address, timezone, telegram_bot_token, telegram_chat_id, viber_bot_token, viber_chat_id, meta_whatsapp_phone_number_id, meta_whatsapp_access_token')
      .eq('id', a.business_id).single()

    const service  = a.services  as unknown as { name: string } | null
    const employee = a.employees as unknown as { name: string } | null
    const tz = biz?.timezone ?? 'UTC'
    const date = formatEmailDate(a.starts_at, tz, biz?.notification_language)
    const time = formatEmailTime(a.starts_at, tz, biz?.notification_language)

    // WhatsApp → client (whatsapp_number, else phone)
    if (client && (client.whatsapp_number || client.phone)) {
      await sendWhatsAppMessage(biz, client.whatsapp_number || client.phone,
        waReminder(waLang(biz?.notification_language), {
          clientName: client.name, serviceName: service?.name ?? '—', businessName: biz?.name ?? '',
          startsAt: a.starts_at, timezone: tz, employeeName: employee?.name, address: biz?.address, oneHour: true,
        })
      )
    }
    // Email → клиенту
    if (client?.email) {
      try {
        await sendReminder({
          lang: biz?.notification_language,
          to: client.email, clientName: client.name,
          businessName: biz?.name ?? '', serviceName: service?.name ?? '—',
          date, time,
          employeeName: employee?.name ?? undefined,
          address: biz?.address ?? undefined,
          isOneHour: true,
        })
      } catch (err) {
        console.error('[cron/notify] sendReminder 1h error:', err)
      }
    }
    results.push(`reminder_1h:${a.id}`)
  }

  // ── 3. Thank-you ─────────────────────────────────────────────────────────────
  const twoHoursAgo = new Date(now.getTime() - 2 * 3600_000).toISOString()
  debug.window_thankyou = { from: twoHoursAgo, to: now.toISOString() }

  const { data: completed, error: errTy } = await supabase
    .from('appointments')
    .select('id, business_id, services(name), clients(name, email, phone, whatsapp_number, viber_user_id, telegram_id)')
    .eq('status', 'completed')
    .gte('ends_at', twoHoursAgo)
    .lte('ends_at', now.toISOString())
  debug.thankyou = { count: completed?.length ?? 0, error: errTy?.message ?? null }

  for (const a of completed ?? []) {
    if (!await logged(a.business_id, a.id, 'thankyou')) continue

    const { data: biz } = await supabase
      .from('businesses')
      .select('id, currency, notification_language, name, slug, telegram_bot_token, telegram_chat_id, viber_bot_token, viber_chat_id, meta_whatsapp_phone_number_id, meta_whatsapp_access_token')
      .eq('id', a.business_id).single()

    const client  = a.clients  as unknown as { name: string; email: string | null; phone: string | null; whatsapp_number: string | null; viber_user_id: string | null; telegram_id: string | null } | null
    const service = a.services as unknown as { name: string } | null
    const bookingUrl = biz?.slug ? `${APP_URL}/book/${biz.slug}` : undefined

    // WhatsApp → client
    if (client && (client.whatsapp_number || client.phone)) {
      await sendWhatsAppMessage(biz, client.whatsapp_number || client.phone,
        waThankYou(waLang(biz?.notification_language), { clientName: client.name, serviceName: service?.name ?? '—', businessName: biz?.name ?? '', bookingUrl })
      )
    }
    // Email → клиенту
    if (client?.email) {
      await sendThankYou({
        lang: biz?.notification_language,
        to: client.email, clientName: client.name,
        businessName: biz?.name ?? '',
        serviceName: service?.name ?? '—',
        bookingUrl,
      })
    }
    results.push(`thankyou:${a.id}`)
  }

  // ── 4. Re-activation ─────────────────────────────────────────────────────────
  const reactivStart = new Date(now)
  reactivStart.setDate(reactivStart.getDate() - 30)
  reactivStart.setHours(0, 0, 0, 0)
  const reactivEnd = new Date(reactivStart)
  reactivEnd.setHours(23, 59, 59, 999)

  debug.window_reactivation = { from: reactivStart.toISOString(), to: reactivEnd.toISOString() }

  const { data: dormant, error: errRe } = await supabase
    .from('clients')
    .select('id, name, email, phone, whatsapp_number, viber_user_id, telegram_id, business_id')
    .gte('last_visit_at', reactivStart.toISOString())
    .lte('last_visit_at', reactivEnd.toISOString())
  debug.reactivation = { count: dormant?.length ?? 0, error: errRe?.message ?? null }

  for (const c of dormant ?? []) {
    if (!c.email && !c.whatsapp_number && !c.phone && !c.viber_user_id && !c.telegram_id) continue
    if (!await logged(c.business_id, c.id, 'reactivation')) continue

    const { data: biz } = await supabase.from('businesses').select('id, currency, notification_language, name, slug, telegram_bot_token, telegram_chat_id, viber_bot_token, meta_whatsapp_phone_number_id, meta_whatsapp_access_token').eq('id', c.business_id).single()
    const bookingUrl = biz?.slug ? `${APP_URL}/book/${biz.slug}` : undefined

    // WhatsApp → client
    if (c.whatsapp_number || c.phone) {
      await sendWhatsAppMessage(biz, c.whatsapp_number || c.phone,
        waReactivation(waLang(biz?.notification_language), { clientName: c.name, businessName: biz?.name ?? '', bookingUrl })
      )
    }
    // Email → клиенту
    if (c.email) {
      await sendReactivation({
        lang: biz?.notification_language,
        to: c.email, clientName: c.name,
        businessName: biz?.name ?? '',
        bookingUrl,
      })
    }
    results.push(`reactivation:${c.id}`)
  }

  // ── 5. Birthday ───────────────────────────────────────────────────────────────
  // .like() не работает на колонке типа date в PostgREST — фильтруем в JS
  const todayMD = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const { data: allClientsWithBday } = await supabase
    .from('clients')
    .select('id, name, email, phone, whatsapp_number, viber_user_id, telegram_id, birthday, business_id')
    .not('birthday', 'is', null)

  const bdays = (allClientsWithBday ?? []).filter(
    (c) => typeof c.birthday === 'string' && c.birthday.slice(5) === todayMD
  )

  for (const c of bdays ?? []) {
    if (!c.email && !c.whatsapp_number && !c.phone && !c.viber_user_id && !c.telegram_id) continue
    const year = now.getFullYear()
    if (!await logged(c.business_id, `${c.id}_bday_${year}`, 'birthday')) continue

    const { data: biz } = await supabase.from('businesses').select('id, currency, notification_language, name, slug, telegram_bot_token, telegram_chat_id, viber_bot_token, meta_whatsapp_phone_number_id, meta_whatsapp_access_token').eq('id', c.business_id).single()
    const bookingUrl = biz?.slug ? `${APP_URL}/book/${biz.slug}` : undefined

    // WhatsApp → client
    if (c.whatsapp_number || c.phone) {
      await sendWhatsAppMessage(biz, c.whatsapp_number || c.phone,
        waBirthday(waLang(biz?.notification_language), { clientName: c.name, businessName: biz?.name ?? '', bookingUrl })
      )
    }
    // Email → клиенту
    if (c.email) {
      await sendBirthday({
        lang: biz?.notification_language,
        to: c.email, clientName: c.name,
        businessName: biz?.name ?? '',
        bookingUrl,
      })
    }
    results.push(`birthday:${c.id}`)
  }

  // ── 6. Clube de assinatura: cobrança da mensalidade (fork Duollab) ───────────
  // On the due date (business timezone, 9h–20h) the client gets the fee with a
  // Pix "copia e cola". One message per cycle: last_charge_sent_at tells whether
  // this cycle was already charged (by this cron or by the "Cobrar" button).
  // CLUB_GRACE_DAYS days after the due date without payment → 'overdue' (stops working at the POS).
  const { data: dueSubs, error: errClub } = await supabase
    .from('client_subscriptions')
    .select('id, business_id, status, next_charge_date, last_charge_sent_at')
    .in('status', ['active', 'overdue'])
    .lte('next_charge_date', new Date(now.getTime() + 24 * 3600_000).toISOString().slice(0, 10))
  debug.club = { count: dueSubs?.length ?? 0, error: errClub?.message ?? null }

  const clubBiz = new Map<string, Awaited<ReturnType<typeof loadClubBiz>>>()
  async function loadClubBiz(id: string) {
    const { data } = await supabase.from('businesses')
      .select('id, name, currency, timezone, notification_language, pix_key, pix_name, pix_city, meta_whatsapp_phone_number_id, meta_whatsapp_access_token')
      .eq('id', id).single()
    return data
  }

  for (const sub of dueSubs ?? []) {
    if (!clubBiz.has(sub.business_id)) clubBiz.set(sub.business_id, await loadClubBiz(sub.business_id))
    const biz = clubBiz.get(sub.business_id)
    if (!biz) continue
    const tz = biz.timezone ?? 'America/Sao_Paulo'
    const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now)
    const localHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(now))
    if (sub.next_charge_date > localDate) continue

    const daysLate = Math.round((Date.parse(localDate) - Date.parse(sub.next_charge_date)) / 86_400_000)
    if (sub.status === 'active' && daysLate > CLUB_GRACE_DAYS) {
      await supabase.from('client_subscriptions').update({ status: 'overdue' }).eq('id', sub.id)
      results.push(`club_overdue:${sub.id}`)
    }

    const alreadyCharged = !!sub.last_charge_sent_at && sub.last_charge_sent_at.slice(0, 10) >= sub.next_charge_date
    if (alreadyCharged || localHour < 9 || localHour >= 20 || !biz.pix_key) continue
    const r = await sendSubscriptionCharge(supabase, biz, sub.id)
    if (r.ok) results.push(`club_charge:${sub.id}`)
  }

  return NextResponse.json({ ok: true, sent: results.length, results, debug })
}

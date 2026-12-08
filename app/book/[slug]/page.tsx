export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/service'
import { notFound } from 'next/navigation'
import { PublicBookingForm } from './booking-form'
import { getTelegramBotInfo } from '@/lib/telegram'
import { getViberBotInfo } from '@/lib/viber'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react'
import { computeEffectiveHours, type DayHours } from '@/lib/booking-availability'
import { uses12HourClock } from '@/lib/utils'
import { accentColors, hhmmToMin, whatsappNumber, zonedNow } from '@/lib/public-theme'

// The public booking page speaks the business's language (the one it chose for
// client notifications), not the visitor's browser language: a Brazilian
// barbershop's clients should see Portuguese even on an English phone.
const PUBLIC_LOCALES = ['en', 'es', 'it', 'pt'] as const
type PublicLocale = (typeof PUBLIC_LOCALES)[number]
const DEFAULT_PUBLIC_LOCALE: PublicLocale = 'pt'

function publicLocale(lang: string | null | undefined): PublicLocale {
  return (PUBLIC_LOCALES as readonly string[]).includes(lang ?? '') ? (lang as PublicLocale) : DEFAULT_PUBLIC_LOCALE
}

async function loadMessages(locale: PublicLocale) {
  return (await import(`../../../messages/${locale}.json`)).default
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('businesses')
    .select('name, notification_language')
    .eq('slug', params.slug)
    .maybeSingle()

  const locale = publicLocale(data?.notification_language)
  const t = createTranslator({ locale, messages: await loadMessages(locale), namespace: 'publicBooking' })
  return {
    title: data ? t('pageTitle', { name: data.name }) : t('bookAnAppointment'),
  }
}

// Dark palette of the redesign (fork Duollab; look inspired by BarberLab, see NOTICE).
const BG = '#121316'

export default async function PublicBookingPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const supabase = createServiceClient()

  const { data: business } = await supabase
    .from('businesses')
    .select('id, name, type, phone, logo_url, cover_url, currency, slug, timezone, address, brand_color, notification_language')
    .eq('slug', params.slug)
    .maybeSingle()

  if (!business) notFound()

  const locale = publicLocale(business.notification_language)
  const messages = await loadMessages(locale)
  const t = createTranslator({ locale, messages, namespace: 'publicBooking' })

  // Tokens fetched server-side only — never serialised to the client
  const { data: bizTokens } = await supabase
    .from('businesses')
    .select('telegram_bot_token, viber_bot_token')
    .eq('id', business.id)
    .maybeSingle()

  const [
    { data: services },
    { data: employees },
    { data: businessHours },
    telegramInfo,
    viberInfo,
  ] = await Promise.all([
    supabase
      .from('services')
      .select('id, name, description, price, duration_min, category, capacity')
      .eq('business_id', business.id)
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('employees')
      .select('id, name')
      .eq('business_id', business.id)
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('business_hours')
      .select('day_of_week, is_open, open_time, close_time, break_start, break_end')
      .eq('business_id', business.id)
      .order('day_of_week'),
    bizTokens?.telegram_bot_token
      ? getTelegramBotInfo(bizTokens.telegram_bot_token)
      : Promise.resolve({ ok: false as const }),
    bizTokens?.viber_bot_token
      ? getViberBotInfo(bizTokens.viber_bot_token)
      : Promise.resolve({ ok: false as const }),
  ])

  const telegramBotUsername = telegramInfo.ok ? (telegramInfo as { ok: true; result: { username: string } }).result?.username ?? null : null
  const viberBotUri = viberInfo.ok ? (viberInfo as { ok: true; uri?: string }).uri ?? null : null

  const { accent, onAccent } = accentColors(business.brand_color)

  // ── Opening hours, "open now" — all in the business's timezone ───────────
  const hours: DayHours[] = computeEffectiveHours((businessHours ?? []) as DayHours[])
  const now = zonedNow(business.timezone)
  const is12h = uses12HourClock(locale)
  const fmtTime = (hhmm: string) => {
    const min = hhmmToMin(hhmm)
    return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: is12h, timeZone: 'UTC' })
      .format(new Date(Date.UTC(2000, 0, 1, Math.floor(min / 60), min % 60)))
  }
  const today = hours.find((h) => h.day_of_week === now.dow)
  let status: { open: boolean; label: string }
  if (!today || !today.is_open) {
    status = { open: false, label: t('hero.closedToday') }
  } else {
    const openMin = hhmmToMin(today.open_time)
    const closeMin = hhmmToMin(today.close_time)
    const onBreak = today.break_start && today.break_end
      && now.minutes >= hhmmToMin(today.break_start) && now.minutes < hhmmToMin(today.break_end)
    if (now.minutes >= openMin && now.minutes < closeMin && !onBreak) {
      status = { open: true, label: t('hero.openNow', { time: fmtTime(today.close_time) }) }
    } else if (now.minutes < openMin) {
      status = { open: false, label: t('hero.opensLater', { time: fmtTime(today.open_time) }) }
    } else {
      status = { open: false, label: t('hero.closedNow') }
    }
  }
  // Monday first, as Brazilian (and European) week listings usually are.
  const weekOrder = [1, 2, 3, 4, 5, 6, 0]
  const weekdayName = (dow: number) => {
    const s = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2023, 0, 1 + dow)))
    return s.charAt(0).toUpperCase() + s.slice(1)
  }

  const phone = business.phone?.trim() || null
  const waDigits = phone ? whatsappNumber(phone, business.currency) : ''
  const mapsUrl = business.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`
    : null

  const pill = 'inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-100 backdrop-blur transition-colors hover:bg-white/10'
  const card = 'rounded-2xl border border-white/[0.08] bg-[#1A1B1F]'

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
    <div
      lang={locale}
      className="min-h-screen text-zinc-100 antialiased"
      style={{ background: BG, '--accent': accent, '--on-accent': onAccent } as React.CSSProperties}
    >
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="relative h-56 w-full overflow-hidden sm:h-72">
        {business.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={business.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 15% 10%, ${accent}40, transparent 55%), radial-gradient(ellipse at 90% 0%, ${accent}26, transparent 50%), linear-gradient(160deg, #1D1F24 0%, ${BG} 100%)`,
            }}
          />
        )}
        <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${BG} 0%, ${BG}B3 35%, transparent 100%)` }} />
      </div>

      <div className="relative mx-auto -mt-24 max-w-5xl px-4 pb-16 sm:-mt-28 sm:px-6">
        {/* ── Identity ───────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            {business.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={business.logo_url}
                alt={business.name}
                className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-xl sm:h-24 sm:w-24"
                style={{ boxShadow: `0 0 0 4px ${BG}` }}
              />
            ) : (
              <div
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-3xl font-bold shadow-xl sm:h-24 sm:w-24"
                style={{ background: accent, color: onAccent, boxShadow: `0 0 0 4px ${BG}` }}
              >
                {business.name[0]?.toUpperCase()}
              </div>
            )}
            <div className="min-w-0 pb-1">
              <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{business.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: status.open ? accent : '#71717A' }}
                  />
                  <span className={status.open ? 'text-zinc-100' : ''}>{status.label}</span>
                </span>
                {business.address && (
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{business.address}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {(phone || mapsUrl) && (
            <div className="flex flex-wrap gap-2">
              {phone && waDigits.length >= 8 && (
                <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer" className={pill}>
                  <MessageCircle className="h-4 w-4" style={{ color: accent }} />
                  {t('hero.whatsapp')}
                </a>
              )}
              {phone && (
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={pill}>
                  <Phone className="h-4 w-4" style={{ color: accent }} />
                  {t('hero.call')}
                </a>
              )}
              {mapsUrl && (
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={pill}>
                  <Navigation className="h-4 w-4" style={{ color: accent }} />
                  {t('hero.directions')}
                </a>
              )}
            </div>
          )}
        </div>

        {/* ── Booking + info ─────────────────────────────────────────────── */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <section className={`${card} min-w-0 p-5 sm:p-7`}>
            <PublicBookingForm
              business={business}
              services={services ?? []}
              employees={employees ?? []}
              workingHours={businessHours ?? []}
              todayIso={now.iso}
              telegramBotUsername={telegramBotUsername}
              viberBotUri={viberBotUri}
            />
          </section>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className={`${card} p-5`}>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
                <Clock className="h-4 w-4" style={{ color: accent }} />
                {t('info.hoursHeading')}
              </h2>
              <ul className="space-y-1.5 text-sm">
                {weekOrder.map((dow) => {
                  const h = hours.find((x) => x.day_of_week === dow)
                  const isToday = dow === now.dow
                  return (
                    <li
                      key={dow}
                      className={`flex items-center justify-between rounded-lg px-2 py-1 ${isToday ? 'bg-white/5' : ''}`}
                    >
                      <span className={isToday ? 'font-semibold text-zinc-100' : 'text-zinc-400'}>
                        {weekdayName(dow)}
                        {isToday && (
                          <span className="ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold normal-case" style={{ background: `${accent}26`, color: accent }}>
                            {t('info.today')}
                          </span>
                        )}
                      </span>
                      <span className={`tabular-nums ${isToday ? 'text-zinc-100' : 'text-zinc-300'}`}>
                        {h && h.is_open ? `${fmtTime(h.open_time)} – ${fmtTime(h.close_time)}` : t('info.closed')}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>

            {business.address && (
              <div className={`${card} p-5`}>
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
                  <MapPin className="h-4 w-4" style={{ color: accent }} />
                  {t('info.addressHeading')}
                </h2>
                <p className="text-sm text-zinc-200">{business.address}</p>
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: accent }}>
                    <Navigation className="h-4 w-4" />
                    {t('hero.directions')}
                  </a>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
    </NextIntlClientProvider>
  )
}

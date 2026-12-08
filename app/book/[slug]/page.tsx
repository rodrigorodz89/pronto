export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/service'
import { notFound } from 'next/navigation'
import { PublicBookingForm } from './booking-form'
import { getTelegramBotInfo } from '@/lib/telegram'
import { getViberBotInfo } from '@/lib/viber'
import { NextIntlClientProvider, createTranslator } from 'next-intl'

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

export default async function PublicBookingPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const supabase = createServiceClient()

  // Public data — brand_color included for warm/premium design
  const { data: business } = await supabase
    .from('businesses')
    .select('id, name, type, phone, logo_url, currency, slug, timezone, address, brand_color, notification_language')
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

  const brandColor = business.brand_color || '#2D2926'

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
    <div
      lang={locale}
      style={{
        '--brand': brandColor,
        '--brand-light': `${brandColor}18`,
      } as React.CSSProperties}
    >
      {/* Header */}
      <header style={{ background: 'white', borderBottom: '0.5px solid #E8E0D8', padding: '14px 16px' }}>
        <div style={{ maxWidth: 448, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {business.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={business.logo_url} alt={business.name} style={{ width: 38, height: 38, borderRadius: 10, objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 500, fontSize: 16 }}>
              {business.name[0]}
            </div>
          )}
          <div>
            <div style={{ fontSize: 15, fontWeight: 500, color: '#2D2926' }}>{business.name}</div>
            <div style={{ fontSize: 12, color: '#9A8E85' }}>{t('bookAnAppointment')}</div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div style={{ background: '#FBF8F5', minHeight: 'calc(100vh - 67px)', padding: '20px 16px' }}>
        <div style={{ maxWidth: 448, margin: '0 auto' }}>
          <PublicBookingForm
            business={business}
            services={services ?? []}
            employees={employees ?? []}
            workingHours={businessHours ?? []}
            telegramBotUsername={telegramBotUsername}
            viberBotUri={viberBotUri}
          />
        </div>
      </div>
    </div>
    </NextIntlClientProvider>
  )
}

'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, uses12HourClock } from '@/lib/utils'
import {
  Brush, CalendarDays, CalendarPlus, Check, ChevronLeft, ChevronRight, Clock, Crown, Droplets, Eye,
  HandHeart, Loader2, Palette, Scissors, Sparkles, User, Users, type LucideIcon,
} from 'lucide-react'
import { buildGCalUrl } from '@/lib/gcal'
import { useLocale, useTranslations } from 'next-intl'
import { computeEffectiveHours, type DayHours } from '@/lib/booking-availability'
import { addDaysIso, dowOfIso, hhmmToMin, zonedNow } from '@/lib/public-theme'

// Dark redesign of the public booking flow (fork Duollab). The look is inspired
// by BarberLab (Apache-2.0, see NOTICE); the slot/booking logic is Pronto's.
// Colours come from the page: --accent / --on-accent.

interface Service { id: string; name: string; description: string | null; price: number; duration_min: number; category: string | null; capacity: number }
interface Employee { id: string; name: string }
interface Business { id: string; name: string; currency: string; slug: string; timezone: string | null; address?: string | null }

interface Props {
  business: Business
  services: Service[]
  employees: Employee[]
  workingHours: DayHours[]
  /** Today's date (YYYY-MM-DD) in the business's timezone, computed on the server. */
  todayIso: string
  telegramBotUsername: string | null
  viberBotUri: string | null
}

type Step = 'service' | 'employee' | 'datetime' | 'contact' | 'done'

/** How many days ahead the client can pick from. */
const BOOKING_WINDOW_DAYS = 30

function generateSlots(openTime: string, closeTime: string, durationMin: number): string[] {
  const [oh, om] = openTime.split(':').map(Number)
  const [ch, cm] = closeTime.split(':').map(Number)
  const start = oh * 60 + om
  const end = ch * 60 + cm
  const slots: string[] = []
  let cur = start
  while (cur + durationMin <= end) {
    slots.push(`${String(Math.floor(cur / 60)).padStart(2, '0')}:${String(cur % 60).padStart(2, '0')}`)
    cur += durationMin
  }
  return slots
}

/** Picks an icon from the service name/category (pt, en, es, it keywords). */
function serviceIcon(s: Service): LucideIcon {
  const text = `${s.name} ${s.category ?? ''}`.toLowerCase()
  const has = (...words: string[]) => words.some((w) => text.includes(w))
  if (s.name.includes('+') || has('combo', 'pacote', 'pack', 'vip', 'premium', 'dia do noivo')) return Crown
  if (has('pigment', 'color', 'colore', 'tint', 'luzes', 'mecha', 'reflexo', 'platin', 'nevou')) return Palette
  if (has('barba', 'beard', 'barbe', 'bigode', 'navalha', 'shave', 'afeita')) return Brush
  if (has('sobrancelha', 'eyebrow', 'ceja', 'sopracc', 'cílio', 'cilio')) return Eye
  if (has('hidrat', 'lavag', 'wash', 'shampoo', 'lav', 'tratamento', 'treatment', 'relax', 'progressiva', 'botox')) return Droplets
  if (has('unha', 'manicure', 'pedicure', 'nail', 'mão', 'mano', 'massag', 'spa')) return HandHeart
  if (has('corte', 'cut', 'cabelo', 'hair', 'pelo', 'taglio', 'tesoura', 'máquina', 'degrad', 'fade')) return Scissors
  return Sparkles
}

// ─── Style atoms ─────────────────────────────────────────────────────────────

const optionCard =
  'group flex w-full items-center gap-4 rounded-2xl border bg-white/[0.02] p-4 text-left transition-colors hover:border-[color-mix(in_srgb,var(--accent)_60%,transparent)] hover:bg-white/[0.04]'
const inputCls =
  'h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-[15px] text-zinc-100 placeholder:text-zinc-500 outline-none transition-colors focus:border-[var(--accent)]'
const primaryBtn =
  'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-[15px] font-semibold text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40'
const secondaryBtn =
  'flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 text-[15px] font-medium text-zinc-100 transition-colors hover:bg-white/10'

function Heading({ text, sub }: { text: string; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-bold tracking-tight text-zinc-50">{text}</h2>
      {sub && <p className="mt-1 text-sm text-zinc-400">{sub}</p>}
    </div>
  )
}

function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-400 transition-colors hover:text-zinc-100">
      <ChevronLeft className="h-4 w-4" />
      {label.replace(/^←\s*/, '')}
    </button>
  )
}

function Notice({ tone, children }: { tone: 'warn' | 'error' | 'muted'; children: React.ReactNode }) {
  const cls = {
    warn: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    error: 'border-red-400/30 bg-red-500/10 text-red-200',
    muted: 'border-white/10 bg-white/[0.03] text-zinc-400',
  }[tone]
  return <div className={`rounded-xl border p-3 text-sm ${cls}`}>{children}</div>
}

// ─────────────────────────────────────────────────────────────────────────────

export function PublicBookingForm({ business, services, employees, workingHours, todayIso, telegramBotUsername, viberBotUri }: Props) {
  const supabase = createClient()
  const t = useTranslations('publicBooking')

  const hasEmployeeStep = employees.length > 1

  const [step, setStep] = useState<Step>('service')
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedEmployee, setSelectedEmployee] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [contact, setContact] = useState({ name: '', phone: '', email: '' })
  const [saving, setSaving] = useState(false)
  const [slotTakenError, setSlotTakenError] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [clientId, setClientId] = useState<string | null>(null)
  const [clientHasTelegram, setClientHasTelegram] = useState(false)

  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [slotSpotsLeft, setSlotSpotsLeft] = useState<Record<string, number>>({})
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [dayClosed, setDayClosed] = useState(false)

  const dayStrip = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)

  const effectiveHours: DayHours[] = computeEffectiveHours(workingHours)
  const isOpenOn = (iso: string) => effectiveHours.find((h) => h.day_of_week === dowOfIso(iso))?.is_open ?? false
  const today = todayIso
  const days = Array.from({ length: BOOKING_WINDOW_DAYS }, (_, i) => addDaysIso(today, i))
  // First day that still has room: today only if the chosen service still fits before closing.
  function firstBookableDay(durationMin: number): string {
    const now = zonedNow(business.timezone)
    return days.find((iso) => {
      if (!isOpenOn(iso)) return false
      if (iso !== now.iso) return true
      const h = effectiveHours.find((x) => x.day_of_week === dowOfIso(iso))!
      return now.minutes + 30 + durationMin <= hhmmToMin(h.close_time)
    }) ?? ''
  }

  // Keep the step heading in view when moving between steps on a phone.
  useEffect(() => {
    const el = topRef.current
    if (!el || step === 'service') return
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [step])

  async function loadSlots(selectedDate: string, svc: Service, employeeId: string) {
    setLoadingSlots(true)
    setDayClosed(false)
    setAvailableSlots([])
    setTime('')

    const dow = dowOfIso(selectedDate)
    const dayHours = effectiveHours.find((h) => h.day_of_week === dow)

    if (!dayHours || !dayHours.is_open) {
      setDayClosed(true)
      setLoadingSlots(false)
      return
    }

    let slots = generateSlots(dayHours.open_time, dayHours.close_time, svc.duration_min)

    if (dayHours.break_start && dayHours.break_end) {
      const [brh, brm] = dayHours.break_start.split(':').map(Number)
      const [beh, bem] = dayHours.break_end.split(':').map(Number)
      const breakStartMin = brh * 60 + brm
      const breakEndMin = beh * 60 + bem
      slots = slots.filter((slot) => {
        const [sh, sm] = slot.split(':').map(Number)
        const slotStartMin = sh * 60 + sm
        const slotEndMin = slotStartMin + svc.duration_min
        return !(slotStartMin < breakEndMin && slotEndMin > breakStartMin)
      })
    }

    // "Now" in the business's timezone, not the visitor's.
    const now = zonedNow(business.timezone)
    if (selectedDate === now.iso) {
      const nowMin = now.minutes + 30
      slots = slots.filter((slot) => {
        const [sh, sm] = slot.split(':').map(Number)
        return sh * 60 + sm > nowMin
      })
    }

    const capacity = svc.capacity ?? 1
    const spotsMap: Record<string, number> = {}

    try {
      const { data: booked } = await supabase.rpc('get_booked_slots', {
        p_business_id: business.id,
        p_date: selectedDate,
        p_employee_id: capacity > 1 ? null : (employeeId || null),
      })

      slots = slots.filter((slot) => {
        const [sh, sm] = slot.split(':').map(Number)
        const slotStartMin = sh * 60 + sm
        const slotEndMin = slotStartMin + svc.duration_min

        const bookedCount = (booked ?? []).filter(({ starts_at, ends_at }: { starts_at: string; ends_at: string }) => {
          const toBusinessMin = (iso: string) => {
            const tz = business.timezone ?? 'UTC'
            const parts = new Intl.DateTimeFormat('en-US', {
              timeZone: tz,
              hour: '2-digit', minute: '2-digit', hour12: false,
            }).formatToParts(new Date(iso))
            const h = parseInt(parts.find((p) => p.type === 'hour')?.value ?? '0')
            const m = parseInt(parts.find((p) => p.type === 'minute')?.value ?? '0')
            return (h % 24) * 60 + m
          }
          const bStartMin = toBusinessMin(starts_at)
          const bEndMin   = toBusinessMin(ends_at)
          return slotStartMin < bEndMin && slotEndMin > bStartMin
        }).length

        const spotsLeft = capacity - bookedCount
        if (spotsLeft > 0) {
          spotsMap[slot] = spotsLeft
          return true
        }
        return false
      })
    } catch {
      slots.forEach((slot) => { spotsMap[slot] = capacity })
    }

    setAvailableSlots(slots)
    setSlotSpotsLeft(spotsMap)
    setLoadingSlots(false)
  }

  useEffect(() => {
    if (!date || !selectedService) {
      setAvailableSlots([])
      setDayClosed(false)
      return
    }
    loadSlots(date, selectedService, selectedEmployee)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, selectedService, selectedEmployee])

  async function submit() {
    if (!selectedService || !date || !time || !contact.name) return
    if (!contact.phone && !contact.email) {
      setBookingError(t('errorContactRequired'))
      return
    }
    if (contact.phone && !/^[\d\s\+\-\(\)\.]{7,}$/.test(contact.phone)) {
      setBookingError(t('errorPhone'))
      return
    }
    if (contact.email && !contact.email.includes('@')) {
      setBookingError(t('errorEmail'))
      return
    }
    setSaving(true)
    setSlotTakenError(false)
    setBookingError(null)

    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId:  business.id,
          serviceId:   selectedService.id,
          employeeId:  selectedEmployee || null,
          date,
          time,
          name:  contact.name,
          phone: contact.phone || null,
          email: contact.email || null,
        }),
      })

      if (res.status === 409) {
        setSaving(false)
        const body = await res.json().catch(() => null)
        if (body?.error === 'no_staff_available') {
          // Not a real time conflict — retrying with a different slot won't help.
          setBookingError(t('noStaffAvailable'))
          return
        }
        setSlotTakenError(true)
        setTime('')
        setStep('datetime')
        if (selectedService) loadSlots(date, selectedService, selectedEmployee)
        return
      }

      if (res.status === 429) {
        setSaving(false)
        setBookingError(t('errorRateLimit'))
        return
      }

      if (!res.ok) throw new Error(await res.text())

      const data = await res.json()
      setClientId(data.clientId ?? null)
      setClientHasTelegram(data.hasTelegram ?? false)
      setStep('done')
      setSaving(false)
    } catch {
      setSaving(false)
      setBookingError(t('errorGeneric'))
    }
  }

  function goToDatetime(svc: Service | null) {
    if (!date && svc) {
      const first = firstBookableDay(svc.duration_min)
      if (first) setDate(first)
    }
    setStep('datetime')
  }

  function handleSelectService(s: Service) {
    setSelectedService(s)
    if (hasEmployeeStep) setStep('employee')
    else goToDatetime(s)
  }

  function handleSelectEmployee(employeeId: string) {
    setSelectedEmployee(employeeId)
    goToDatetime(selectedService)
  }

  function handleBackFromEmployee() { setStep('service') }
  function handleBackFromDatetime() { setStep(hasEmployeeStep ? 'employee' : 'service') }

  function resetAll() {
    setStep('service')
    setSelectedService(null)
    setSelectedEmployee('')
    setDate('')
    setTime('')
    setContact({ name: '', phone: '', email: '' })
    setAvailableSlots([])
    setClientId(null)
    setClientHasTelegram(false)
    setBookingError(null)
  }

  // Times and dates follow the page language (the business's language), not the visitor's browser.
  const locale = useLocale()
  const is12h = uses12HourClock(locale)

  function formatSlot(slot: string): string {
    const [h, m] = slot.split(':').map(Number)
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: is12h,
    }).format(new Date(2000, 0, 1, h, m))
  }

  function isoToUtcDate(iso: string) {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d))
  }
  const fmtDay = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' }).format(isoToUtcDate(iso)).replace('.', '')
  function formatLongDate(iso: string): string {
    const dayMonth = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(isoToUtcDate(iso))
    if (iso === today) return `${t('days.today')}, ${dayMonth}`
    if (iso === addDaysIso(today, 1)) return `${t('days.tomorrow')}, ${dayMonth}`
    return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(isoToUtcDate(iso))
  }

  const selectedEmployeeObj = employees.find((e) => e.id === selectedEmployee) ?? null
  const price = formatCurrency(selectedService?.price ?? 0, business.currency)

  // ─── Summary of what's been chosen so far ─────────────────────────────────
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  function summary(showTime: boolean) {
    if (!selectedService) return null
    const Icon = serviceIcon(selectedService)
    return (
      <div className="mb-6 rounded-2xl border border-white/[0.08] bg-black/20 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: 'color-mix(in srgb, var(--accent) 15%, transparent)', color: 'var(--accent)' }}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-zinc-100">{selectedService.name}</div>
            <div className="text-xs text-zinc-400">{t('selectService.minutes', { duration: selectedService.duration_min })}</div>
          </div>
          <div className="shrink-0 font-semibold" style={{ color: 'var(--accent)' }}>{price}</div>
        </div>
        {(selectedEmployeeObj || (showTime && date && time)) && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-white/[0.06] pt-3 text-sm text-zinc-300">
            {selectedEmployeeObj && (
              <span className="inline-flex items-center gap-1.5"><User className="h-4 w-4 text-zinc-500" />{selectedEmployeeObj.name}</span>
            )}
            {showTime && date && time && (
              <>
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-zinc-500" />{cap(formatLongDate(date))}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-zinc-500" />{formatSlot(time)}</span>
              </>
            )}
          </div>
        )}
      </div>
    )
  }

  // ─── Done screen ──────────────────────────────────────────────────────────
  if (step === 'done') {
    const telegramLink = telegramBotUsername && clientId
      ? `https://t.me/${telegramBotUsername}?start=client_${clientId}`
      : null
    const viberLink = viberBotUri && clientId
      ? `viber://pa?chatURI=${viberBotUri}&context=client_${clientId}`
      : null

    return (
      <div className="py-2 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_0_40px_-8px_var(--accent)]">
          <Check className="h-8 w-8" strokeWidth={3} />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-50">{t('success.heading')}</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-400">{t('success.body')}</p>

        <div className="mt-6 text-left">
          {summary(true)}
        </div>

        {/* Messenger opt-in — hidden if client already has Telegram connected */}
        {!clientHasTelegram && (telegramLink || viberLink) && (
          <div className="mb-5 rounded-2xl border border-white/[0.08] p-4 text-left">
            <p className="text-sm font-semibold text-zinc-100">{t('success.optInHeading')}</p>
            <p className="mb-3 mt-1 text-xs text-zinc-400">{t('success.optInSub')}</p>
            <div className="flex flex-col gap-2">
              {telegramLink && (
                <a href={telegramLink} target="_blank" rel="noopener noreferrer" className={primaryBtn}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L8.32 13.617l-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.828.942z" /></svg>
                  {t('success.telegramButton')}
                </a>
              )}
              {viberLink && (
                <a href={viberLink} target="_blank" rel="noopener noreferrer" className={primaryBtn}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M11.983.02C8.764.02 3.14 1.016.824 7.236c-.9 2.38-.9 4.944-.9 6.764v.02c0 2.62.44 5.04 1.72 6.72C2.9 22.22 4.74 23 7.4 23h.12c.6 0 1.2-.08 1.68-.28.08-.04.12-.12.12-.2v-2.16c0-.12-.08-.2-.2-.2-.04 0-.12 0-.16.04-.64.28-1.28.36-1.96.36-1.88 0-3.04-.6-3.72-1.84-.6-1.12-.76-2.6-.76-4.36v-.02c0-1.6.04-3.88.72-5.84 1.84-5.08 6.56-5.76 8.76-5.76h.04c2.2 0 6.92.68 8.76 5.76.68 1.96.72 4.24.72 5.84v.02c0 1.76-.16 3.24-.76 4.36-.68 1.24-1.84 1.84-3.72 1.84-.68 0-1.32-.08-1.96-.36-.04-.04-.12-.04-.16-.04-.12 0-.2.08-.2.2v2.16c0 .08.04.16.12.2.48.2 1.08.28 1.68.28h.12c2.66 0 4.5-.78 5.76-2.26 1.28-1.68 1.72-4.1 1.72-6.72v-.02c0-1.82 0-4.38-.9-6.76C20.86 1.016 15.224.02 12.004.02h-.02z" /></svg>
                  {t('success.viberButton')}
                </a>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <a
            href={buildGCalUrl({
              businessName: business.name,
              serviceName: selectedService?.name ?? '',
              employeeName: selectedEmployeeObj?.name,
              date,
              time: time ?? '',
              durationMin: selectedService?.duration_min ?? 60,
              timezone: business.timezone,
              address: business.address,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className={secondaryBtn}
          >
            <CalendarPlus className="h-4 w-4" />
            {t('addToGoogleCalendar')}
          </a>
          <button onClick={resetAll} className={secondaryBtn}>
            {t('success.bookAnother')}
          </button>
        </div>
      </div>
    )
  }

  // ─── Progress ─────────────────────────────────────────────────────────────
  const flow: Exclude<Step, 'done'>[] = ['service', ...(hasEmployeeStep ? ['employee' as const] : []), 'datetime', 'contact']
  const stepTitle: Record<Exclude<Step, 'done'>, string> = {
    service: t('stepSelectService'),
    employee: t('stepChooseSpecialist'),
    datetime: t('stepDatetime'),
    contact: t('stepYourDetails'),
  }
  const current = flow.indexOf(step as Exclude<Step, 'done'>) + 1

  // Slots grouped by part of the day.
  const periods = [
    { key: 'morning' as const, slots: availableSlots.filter((s) => parseInt(s) < 12) },
    { key: 'afternoon' as const, slots: availableSlots.filter((s) => parseInt(s) >= 12 && parseInt(s) < 18) },
    { key: 'evening' as const, slots: availableSlots.filter((s) => parseInt(s) >= 18) },
  ].filter((p) => p.slots.length > 0)

  return (
    <div ref={topRef} className="scroll-mt-4">
      {/* ── Progress bar ──────────────────────────────────────────────────── */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-medium">
          <span className="uppercase tracking-wide" style={{ color: 'var(--accent)' }}>{stepTitle[step as Exclude<Step, 'done'>]}</span>
          <span className="text-zinc-500">{t('progress', { current, total: flow.length })}</span>
        </div>
        <div className="flex gap-1.5">
          {flow.map((s, i) => (
            <div key={s} className="h-1 flex-1 rounded-full" style={{ background: i < current ? 'var(--accent)' : 'rgba(255,255,255,0.08)' }} />
          ))}
        </div>
      </div>

      {/* ── Step 1: Service ───────────────────────────────────────────────── */}
      {step === 'service' && (
        <div>
          <Heading text={t('selectService.heading')} />
          {services.length === 0 ? (
            <Notice tone="muted">{t('selectService.empty')}</Notice>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map((s) => {
                const Icon = serviceIcon(s)
                const isSelected = selectedService?.id === s.id
                return (
                  <button
                    key={s.id}
                    onClick={() => handleSelectService(s)}
                    className={`${optionCard} ${isSelected ? 'border-[var(--accent)]' : 'border-white/[0.08]'}`}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ background: 'color-mix(in srgb, var(--accent) 14%, transparent)', color: 'var(--accent)' }}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-zinc-100">{s.name}</div>
                      {s.description && <div className="mt-0.5 line-clamp-2 text-xs text-zinc-400">{s.description}</div>}
                      <div className="mt-1.5 flex items-center gap-3 text-sm">
                        <span className="font-semibold" style={{ color: 'var(--accent)' }}>{formatCurrency(s.price, business.currency)}</span>
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                          <Clock className="h-3.5 w-3.5" />
                          {t('selectService.minutes', { duration: s.duration_min })}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-zinc-600 transition-colors group-hover:text-[var(--accent)]" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: Employee ──────────────────────────────────────────────── */}
      {step === 'employee' && selectedService && (
        <div>
          <BackLink label={t('selectEmployee.back')} onClick={handleBackFromEmployee} />
          {summary(false)}
          <Heading text={t('selectEmployee.heading')} sub={t('selectEmployee.sub')} />

          <div className="grid gap-3 sm:grid-cols-2">
            <button onClick={() => handleSelectEmployee('')} className={`${optionCard} border-dashed border-white/15`}>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/5 text-zinc-400">
                <Users className="h-5 w-5" />
              </div>
              <span className="flex-1 font-semibold text-zinc-300">{t('selectEmployee.anyone')}</span>
              <ChevronRight className="h-5 w-5 shrink-0 text-zinc-600 transition-colors group-hover:text-[var(--accent)]" />
            </button>

            {employees.map((e) => (
              <button
                key={e.id}
                onClick={() => handleSelectEmployee(e.id)}
                className={`${optionCard} ${selectedEmployee === e.id ? 'border-[var(--accent)]' : 'border-white/[0.08]'}`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold" style={{ background: 'color-mix(in srgb, var(--accent) 16%, transparent)', color: 'var(--accent)' }}>
                  {e.name[0]?.toUpperCase()}
                </div>
                <span className="flex-1 font-semibold text-zinc-100">{e.name}</span>
                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-600 transition-colors group-hover:text-[var(--accent)]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 3: Date & Time ───────────────────────────────────────────── */}
      {step === 'datetime' && selectedService && (
        <div>
          <BackLink label={t('datetime.back')} onClick={handleBackFromDatetime} />
          {summary(false)}
          <Heading text={t('datetime.heading')} />

          {slotTakenError && <div className="mb-4"><Notice tone="warn">{t('slotTaken')}</Notice></div>}

          {/* Day strip */}
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-300">{t('datetime.dateLabel')}</span>
            <div className="hidden gap-1 sm:flex">
              {[-1, 1].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  aria-label={dir < 0 ? '‹' : '›'}
                  onClick={() => dayStrip.current?.scrollBy({ left: dir * 280, behavior: 'smooth' })}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                >
                  {dir < 0 ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              ))}
            </div>
          </div>
          <div
            ref={dayStrip}
            className="-mx-1 mb-6 flex snap-x gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {days.map((iso) => {
              const open = isOpenOn(iso)
              const isSelected = date === iso
              const top = iso === today ? t('days.today') : fmtDay(iso, { weekday: 'short' })
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={!open}
                  onClick={() => { setDate(iso); setSlotTakenError(false) }}
                  className={`flex w-[64px] shrink-0 snap-start flex-col items-center rounded-xl border py-2.5 transition-colors ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                      : open
                        ? 'border-white/10 bg-white/[0.03] text-zinc-100 hover:border-[color-mix(in_srgb,var(--accent)_60%,transparent)]'
                        : 'cursor-not-allowed border-white/[0.04] text-zinc-600 line-through'
                  }`}
                >
                  <span className={`text-[11px] font-medium capitalize ${isSelected ? '' : 'text-zinc-400'}`}>{top}</span>
                  <span className="text-xl font-bold leading-tight">{fmtDay(iso, { day: 'numeric' })}</span>
                  <span className={`text-[11px] capitalize ${isSelected ? '' : 'text-zinc-500'}`}>{fmtDay(iso, { month: 'short' })}</span>
                </button>
              )
            })}
          </div>

          {/* Time grid */}
          {date && (
            <div>
              <span className="mb-2 block text-sm font-medium text-zinc-300">{t('datetime.timeLabel')}</span>
              {loadingSlots ? (
                <div className="flex items-center gap-2 py-4 text-sm text-zinc-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('loadingTimes')}
                </div>
              ) : dayClosed ? (
                <Notice tone="muted">{t('dayClosed')}</Notice>
              ) : availableSlots.length === 0 ? (
                <Notice tone="muted">{t('noSlots')}</Notice>
              ) : (
                <div className="space-y-4">
                  {periods.map((p) => (
                    <div key={p.key}>
                      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">{t(`periods.${p.key}`)}</div>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6">
                        {p.slots.map((ts) => {
                          const isGroup = (selectedService?.capacity ?? 1) > 1
                          const spotsLeft = slotSpotsLeft[ts] ?? selectedService?.capacity ?? 1
                          const isPartial = isGroup && spotsLeft < (selectedService?.capacity ?? 1)
                          const isSelected = time === ts
                          return (
                            <button
                              key={ts}
                              onClick={() => { setTime(ts); setSlotTakenError(false) }}
                              className={`rounded-xl border px-1 py-2.5 text-center text-sm font-semibold tabular-nums transition-colors ${
                                isSelected
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                                  : 'border-white/10 bg-white/[0.03] text-zinc-100 hover:border-[color-mix(in_srgb,var(--accent)_60%,transparent)]'
                              }`}
                            >
                              <div>{formatSlot(ts)}</div>
                              {isPartial && (
                                <div className={`mt-0.5 text-[10px] font-medium ${isSelected ? 'opacity-80' : ''}`} style={isSelected ? undefined : { color: 'var(--accent)' }}>
                                  {t('spotsLeft', { count: spotsLeft })}
                                </div>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <button className={`${primaryBtn} mt-6`} onClick={() => setStep('contact')} disabled={!date || !time}>
            {t('datetime.continue')}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Step 4: Contact ───────────────────────────────────────────────── */}
      {step === 'contact' && (
        <div>
          <BackLink label={t('contact.back')} onClick={() => setStep('datetime')} />
          {summary(true)}
          <Heading text={t('contact.heading')} />

          <div className="flex flex-col gap-4">
            {([
              { key: 'name' as const, label: t('contact.nameLabel'), placeholder: t('contact.namePlaceholder'), type: 'text', auto: 'name' },
              { key: 'phone' as const, label: t('contact.phoneLabel'), placeholder: t('contact.phonePlaceholder'), type: 'tel', auto: 'tel' },
              { key: 'email' as const, label: t('contact.emailLabel'), placeholder: t('contact.emailPlaceholder'), type: 'email', auto: 'email' },
            ] as const).map(({ key, label, placeholder, type, auto }) => (
              <label key={key} className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
                <input
                  type={type}
                  autoComplete={auto}
                  value={contact[key]}
                  onChange={(e) => setContact((c) => ({ ...c, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className={inputCls}
                />
              </label>
            ))}
          </div>

          {bookingError && <div className="mt-4"><Notice tone="error">{bookingError}</Notice></div>}

          <button className={`${primaryBtn} mt-6`} onClick={submit} disabled={!contact.name || saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? t('contact.booking') : t('contact.confirm', { price })}
          </button>
          <p className="mt-3 text-center text-xs text-zinc-500">{t('contact.noRegistration')}</p>
        </div>
      )}
    </div>
  )
}

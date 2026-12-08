/**
 * lib/email.ts
 *
 * High-level email senders + HTML templates.
 * Transport (Resend / SMTP) is chosen in lib/mailer.ts from env variables.
 *
 * Fork Duollab: texts follow the business's notification_language (pt/en/es/it,
 * default pt; the original was English-only), dates come out in that language
 * (lib/wa-messages.ts waDateTime), and the look matches the panel (dark header,
 * green accent).
 */

import { sendMail, getFromAddress } from './mailer'
import { waDateTime, waLang, type WaLang } from './wa-messages'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

const ACCENT = '#16a34a'

// ─── Texts ────────────────────────────────────────────────────────────────────

interface Strings {
  poweredBy: string
  service: string
  date: string
  time: string
  employee: string
  address: string
  confirmedTitle: string
  confirmedBody: (n: string) => string
  seeYou: string
  addToCalendar: string
  confirmedSubject: (service: string, time: string) => string
  reminderTitle: (oneHour: boolean) => string
  reminderBody: (n: string) => string
  lookForward: string
  reminderSubject: (service: string, oneHour: boolean, time: string) => string
  thanksTitle: string
  thanksBody: (n: string, biz: string) => string
  thanksService: (service: string) => string
  bookNext: string
  thanksSubject: (biz: string) => string
  missTitle: string
  missBody: (n: string, biz: string) => string
  missBody2: string
  bookNow: string
  missSubject: (biz: string) => string
  bdayTitle: string
  bdayBody: (n: string, biz: string) => string
  bdayBody2: string
  bookVisit: string
  bdaySubject: (biz: string) => string
  lowTitle: string
  lowBody: (biz: string) => string
  lowRow: (qty: string, min: string) => string
  goInventory: string
  lowSubject: (count: number) => string
}

const S: Record<WaLang, Strings> = {
  pt: {
    poweredBy: 'Enviado por',
    service: 'Serviço', date: 'Data', time: 'Horário', employee: 'Profissional', address: 'Endereço',
    confirmedTitle: 'Agendamento confirmado!',
    confirmedBody: (n) => `Olá, ${n}! Seu horário está confirmado.`,
    seeYou: 'Até lá!',
    addToCalendar: 'Adicionar ao Google Agenda',
    confirmedSubject: (s, t) => `Agendamento confirmado — ${s} às ${t}`,
    reminderTitle: (h) => `Lembrete: seu horário é ${h ? 'daqui a 1 hora' : 'amanhã'}`,
    reminderBody: (n) => `Olá, ${n}! Passando para lembrar do seu próximo horário.`,
    lookForward: 'Esperamos por você!',
    reminderSubject: (s, h, t) => `Lembrete: ${s} ${h ? 'daqui a 1 hora' : 'amanhã'}, às ${t}`,
    thanksTitle: 'Obrigado pela visita!',
    thanksBody: (n) => `Olá, ${n}! Obrigado pela preferência. Esperamos ver você de novo em breve!`,
    thanksService: (s) => `Você fez: <strong>${s}</strong>`,
    bookNext: 'Agendar o próximo horário',
    thanksSubject: (b) => `Obrigado pela visita — ${b}`,
    missTitle: 'Sentimos sua falta!',
    missBody: (n) => `Olá, ${n}! Faz um tempo desde a sua última visita.`,
    missBody2: 'Adoraríamos ver você de novo. Agende quando quiser, leva só um minuto.',
    bookNow: 'Agendar agora',
    missSubject: (b) => `Sentimos sua falta — ${b}`,
    bdayTitle: '🎂 Feliz aniversário!',
    bdayBody: (n) => `Olá, ${n}! Toda a nossa equipe deseja um aniversário maravilhoso para você!`,
    bdayBody2: 'Para comemorar, venha se cuidar com a gente.',
    bookVisit: 'Agendar uma visita',
    bdaySubject: (b) => `Feliz aniversário! 🎂 — ${b}`,
    lowTitle: 'Alerta de estoque baixo',
    lowBody: () => 'Estes itens estão acabando:',
    lowRow: (q, m) => `${q} (mínimo: ${m})`,
    goInventory: 'Abrir o estoque',
    lowSubject: (c) => `Estoque baixo — ${c} ${c > 1 ? 'itens acabando' : 'item acabando'}`,
  },
  en: {
    poweredBy: 'Powered by',
    service: 'Service', date: 'Date', time: 'Time', employee: 'Employee', address: 'Address',
    confirmedTitle: 'Booking confirmed!',
    confirmedBody: (n) => `Hi ${n}, your appointment is confirmed.`,
    seeYou: 'See you soon!',
    addToCalendar: 'Add to Google Calendar',
    confirmedSubject: (s, t) => `Booking confirmed — ${s} at ${t}`,
    reminderTitle: (h) => `Reminder: your appointment is ${h ? 'in 1 hour' : 'tomorrow'}`,
    reminderBody: (n) => `Hi ${n}, just a friendly reminder about your upcoming appointment.`,
    lookForward: 'We look forward to seeing you!',
    reminderSubject: (s, h, t) => `Reminder: ${s} ${h ? 'in 1 hour' : 'tomorrow'} at ${t}`,
    thanksTitle: 'Thank you for your visit!',
    thanksBody: (n, b) => `Hi ${n}, thank you for choosing ${b}. We hope to see you again!`,
    thanksService: (s) => `You were in for: <strong>${s}</strong>`,
    bookNext: 'Book your next appointment',
    thanksSubject: (b) => `Thanks for visiting ${b}!`,
    missTitle: 'We miss you!',
    missBody: (n, b) => `Hi ${n}, it's been a while since your last visit to ${b}.`,
    missBody2: "We'd love to see you again. Book your next appointment anytime — it only takes a minute.",
    bookNow: 'Book now',
    missSubject: (b) => `${b} misses you — book your next visit`,
    bdayTitle: '🎂 Happy Birthday!',
    bdayBody: (n, b) => `Hi ${n}, wishing you a wonderful birthday from the whole team at ${b}!`,
    bdayBody2: 'To celebrate, come in and treat yourself.',
    bookVisit: 'Book a visit',
    bdaySubject: (b) => `Happy Birthday from ${b}! 🎂`,
    lowTitle: 'Low-stock alert',
    lowBody: (b) => `The following items in ${b} are running low:`,
    lowRow: (q, m) => `${q} (threshold: ${m})`,
    goInventory: 'Go to Inventory',
    lowSubject: (c) => `Low-stock alert — ${c} item${c > 1 ? 's' : ''} running low`,
  },
  es: {
    poweredBy: 'Enviado por',
    service: 'Servicio', date: 'Fecha', time: 'Hora', employee: 'Profesional', address: 'Dirección',
    confirmedTitle: '¡Reserva confirmada!',
    confirmedBody: (n) => `¡Hola, ${n}! Tu cita está confirmada.`,
    seeYou: '¡Hasta pronto!',
    addToCalendar: 'Añadir a Google Calendar',
    confirmedSubject: (s, t) => `Reserva confirmada — ${s} a las ${t}`,
    reminderTitle: (h) => `Recordatorio: tu cita es ${h ? 'dentro de 1 hora' : 'mañana'}`,
    reminderBody: (n) => `¡Hola, ${n}! Te recordamos tu próxima cita.`,
    lookForward: '¡Te esperamos!',
    reminderSubject: (s, h, t) => `Recordatorio: ${s} ${h ? 'dentro de 1 hora' : 'mañana'}, a las ${t}`,
    thanksTitle: '¡Gracias por tu visita!',
    thanksBody: (n, b) => `¡Hola, ${n}! Gracias por elegir ${b}. ¡Esperamos verte de nuevo!`,
    thanksService: (s) => `Tu servicio: <strong>${s}</strong>`,
    bookNext: 'Reservar tu próxima cita',
    thanksSubject: (b) => `¡Gracias por visitar ${b}!`,
    missTitle: '¡Te extrañamos!',
    missBody: (n, b) => `¡Hola, ${n}! Hace tiempo que no nos visitas en ${b}.`,
    missBody2: 'Nos encantaría verte de nuevo. Reserva cuando quieras, solo lleva un minuto.',
    bookNow: 'Reservar ahora',
    missSubject: (b) => `${b} te extraña — reserva tu próxima visita`,
    bdayTitle: '🎂 ¡Feliz cumpleaños!',
    bdayBody: (n, b) => `¡Hola, ${n}! Todo el equipo de ${b} te desea un cumpleaños maravilloso.`,
    bdayBody2: 'Para celebrarlo, ven a darte un gusto.',
    bookVisit: 'Reservar una visita',
    bdaySubject: (b) => `¡Feliz cumpleaños de parte de ${b}! 🎂`,
    lowTitle: 'Alerta de stock bajo',
    lowBody: (b) => `Estos artículos de ${b} se están agotando:`,
    lowRow: (q, m) => `${q} (mínimo: ${m})`,
    goInventory: 'Ir al inventario',
    lowSubject: (c) => `Stock bajo — ${c} ${c > 1 ? 'artículos agotándose' : 'artículo agotándose'}`,
  },
  it: {
    poweredBy: 'Inviato con',
    service: 'Servizio', date: 'Data', time: 'Ora', employee: 'Professionista', address: 'Indirizzo',
    confirmedTitle: 'Prenotazione confermata!',
    confirmedBody: (n) => `Ciao ${n}, il tuo appuntamento è confermato.`,
    seeYou: 'A presto!',
    addToCalendar: 'Aggiungi a Google Calendar',
    confirmedSubject: (s, t) => `Prenotazione confermata — ${s} alle ${t}`,
    reminderTitle: (h) => `Promemoria: il tuo appuntamento è ${h ? 'tra 1 ora' : 'domani'}`,
    reminderBody: (n) => `Ciao ${n}, ti ricordiamo il tuo prossimo appuntamento.`,
    lookForward: 'Ti aspettiamo!',
    reminderSubject: (s, h, t) => `Promemoria: ${s} ${h ? 'tra 1 ora' : 'domani'} alle ${t}`,
    thanksTitle: 'Grazie per la visita!',
    thanksBody: (n, b) => `Ciao ${n}, grazie per aver scelto ${b}. Speriamo di rivederti presto!`,
    thanksService: (s) => `Il tuo servizio: <strong>${s}</strong>`,
    bookNext: 'Prenota il prossimo appuntamento',
    thanksSubject: (b) => `Grazie per aver visitato ${b}!`,
    missTitle: 'Ci manchi!',
    missBody: (n, b) => `Ciao ${n}, è passato un po' dalla tua ultima visita da ${b}.`,
    missBody2: 'Ci farebbe piacere rivederti. Prenota quando vuoi, basta un minuto.',
    bookNow: 'Prenota ora',
    missSubject: (b) => `${b} sente la tua mancanza — prenota la prossima visita`,
    bdayTitle: '🎂 Buon compleanno!',
    bdayBody: (n, b) => `Ciao ${n}, tutto il team di ${b} ti augura un compleanno meraviglioso!`,
    bdayBody2: 'Per festeggiare, vieni a concederti un momento per te.',
    bookVisit: 'Prenota una visita',
    bdaySubject: (b) => `Buon compleanno da ${b}! 🎂`,
    lowTitle: 'Avviso scorte basse',
    lowBody: (b) => `Questi articoli di ${b} stanno finendo:`,
    lowRow: (q, m) => `${q} (minimo: ${m})`,
    goInventory: 'Vai al magazzino',
    lowSubject: (c) => `Scorte basse — ${c} ${c > 1 ? 'articoli in esaurimento' : 'articolo in esaurimento'}`,
  },
}

// ─── Shared layout ────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

function layout(lang: WaLang, businessName: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="${lang === 'pt' ? 'pt-BR' : lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(businessName)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;border:1px solid #e4e4e7;overflow:hidden;">
          <tr>
            <td style="background:#121316;padding:20px 32px;border-bottom:3px solid ${ACCENT};">
              <span style="color:#ffffff;font-size:20px;font-weight:700;">${esc(businessName)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${body}
            </td>
          </tr>
          <tr>
            <td style="background:#fafafa;padding:16px 32px;border-top:1px solid #e4e4e7;">
              <p style="margin:0;font-size:12px;color:#a1a1aa;">
                ${S[lang].poweredBy} <a href="${APP_URL}" style="color:${ACCENT};text-decoration:none;">Duollab Barber</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function btn(text: string, href: string) {
  return `<a href="${href}" style="display:inline-block;margin-top:20px;padding:12px 24px;background:${ACCENT};color:#fff;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;">${text}</a>`
}

function h1(text: string) {
  return `<h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#18181b;">${text}</h1>`
}

function p(text: string) {
  return `<p style="margin:8px 0;font-size:15px;color:#3f3f46;line-height:1.6;">${text}</p>`
}

function info(rows: [string, string][]) {
  const cells = rows
    .map(
      ([label, value]) => `
    <tr>
      <td style="padding:8px 12px;font-size:14px;color:#71717a;width:140px;border-bottom:1px solid #f4f4f5;">${label}</td>
      <td style="padding:8px 12px;font-size:14px;color:#18181b;font-weight:500;border-bottom:1px solid #f4f4f5;">${value}</td>
    </tr>`
    )
    .join('')
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #e4e4e7;border-radius:8px;overflow:hidden;">${cells}</table>`
}

type Lang = { lang?: string | null }

function apptRows(s: Strings, o: { serviceName: string; date: string; time: string; employeeName?: string; address?: string }): [string, string][] {
  return [
    [s.service, esc(o.serviceName)],
    [s.date, esc(cap(o.date))],
    [s.time, esc(o.time)],
    ...(o.employeeName ? [[s.employee, esc(o.employeeName)] as [string, string]] : []),
    ...(o.address ? [[s.address, esc(o.address)] as [string, string]] : []),
  ]
}

// ─── Booking confirmation ─────────────────────────────────────────────────────

export async function sendBookingConfirmation(opts: Lang & {
  to: string
  clientName: string
  businessName: string
  serviceName: string
  date: string
  time: string
  employeeName?: string
  address?: string
  calendarUrl?: string
}) {
  const lang = waLang(opts.lang); const s = S[lang]
  const body = `
    ${h1(s.confirmedTitle)}
    ${p(s.confirmedBody(esc(firstName(opts.clientName))))}
    ${info(apptRows(s, opts))}
    ${p(s.seeYou)}
    ${opts.calendarUrl ? p(`<a href="${opts.calendarUrl}" style="color:${ACCENT};">${s.addToCalendar}</a>`) : ''}
  `
  return sendMail({
    from: getFromAddress(opts.businessName),
    to: opts.to,
    subject: s.confirmedSubject(opts.serviceName, opts.time),
    html: layout(lang, opts.businessName, body),
  })
}

// ─── Reminder ─────────────────────────────────────────────────────────────────

export async function sendReminder(opts: Lang & {
  to: string
  clientName: string
  businessName: string
  serviceName: string
  date: string
  time: string
  employeeName?: string
  address?: string
  isOneHour?: boolean
}) {
  const lang = waLang(opts.lang); const s = S[lang]; const oneHour = !!opts.isOneHour
  const body = `
    ${h1(s.reminderTitle(oneHour))}
    ${p(s.reminderBody(esc(firstName(opts.clientName))))}
    ${info(apptRows(s, opts))}
    ${p(s.lookForward)}
  `
  return sendMail({
    from: getFromAddress(opts.businessName),
    to: opts.to,
    subject: s.reminderSubject(opts.serviceName, oneHour, opts.time),
    html: layout(lang, opts.businessName, body),
  })
}

// ─── Thank-you ────────────────────────────────────────────────────────────────

export async function sendThankYou(opts: Lang & {
  to: string
  clientName: string
  businessName: string
  serviceName: string
  bookingUrl?: string
}) {
  const lang = waLang(opts.lang); const s = S[lang]
  const body = `
    ${h1(s.thanksTitle)}
    ${p(s.thanksBody(esc(firstName(opts.clientName)), esc(opts.businessName)))}
    ${p(s.thanksService(esc(opts.serviceName)))}
    ${opts.bookingUrl ? btn(s.bookNext, opts.bookingUrl) : ''}
  `
  return sendMail({
    from: getFromAddress(opts.businessName),
    to: opts.to,
    subject: s.thanksSubject(opts.businessName),
    html: layout(lang, opts.businessName, body),
  })
}

// ─── Re-activation ────────────────────────────────────────────────────────────

export async function sendReactivation(opts: Lang & {
  to: string
  clientName: string
  businessName: string
  bookingUrl?: string
}) {
  const lang = waLang(opts.lang); const s = S[lang]
  const body = `
    ${h1(s.missTitle)}
    ${p(s.missBody(esc(firstName(opts.clientName)), esc(opts.businessName)))}
    ${p(s.missBody2)}
    ${opts.bookingUrl ? btn(s.bookNow, opts.bookingUrl) : ''}
  `
  return sendMail({
    from: getFromAddress(opts.businessName),
    to: opts.to,
    subject: s.missSubject(opts.businessName),
    html: layout(lang, opts.businessName, body),
  })
}

// ─── Birthday ─────────────────────────────────────────────────────────────────

export async function sendBirthday(opts: Lang & {
  to: string
  clientName: string
  businessName: string
  bookingUrl?: string
}) {
  const lang = waLang(opts.lang); const s = S[lang]
  const body = `
    ${h1(s.bdayTitle)}
    ${p(s.bdayBody(esc(firstName(opts.clientName)), esc(opts.businessName)))}
    ${p(s.bdayBody2)}
    ${opts.bookingUrl ? btn(s.bookVisit, opts.bookingUrl) : ''}
  `
  return sendMail({
    from: getFromAddress(opts.businessName),
    to: opts.to,
    subject: s.bdaySubject(opts.businessName),
    html: layout(lang, opts.businessName, body),
  })
}

// ─── Low-stock alert ──────────────────────────────────────────────────────────

export async function sendLowStockAlert(opts: Lang & {
  to: string
  businessName: string
  items: { name: string; quantity: number; unit: string; threshold: number }[]
}) {
  const lang = waLang(opts.lang); const s = S[lang]
  const rows = opts.items.map(
    (i) => [esc(i.name), esc(s.lowRow(`${i.quantity} ${i.unit}`.trim(), `${i.threshold} ${i.unit}`.trim()))] as [string, string]
  )
  const body = `
    ${h1(s.lowTitle)}
    ${p(s.lowBody(esc(opts.businessName)))}
    ${info(rows)}
    ${btn(s.goInventory, `${APP_URL}/inventory`)}
  `
  return sendMail({
    from: getFromAddress(opts.businessName),
    to: opts.to,
    subject: s.lowSubject(opts.items.length),
    html: layout(lang, opts.businessName, body),
  })
}

// ─── Name helpers ─────────────────────────────────────────────────────────────

/**
 * "JOÃO ARAÚJO" → "João Araújo", "kostya" → "Kostya". Word by word, so accented
 * letters don't count as word breaks (the original \b\w gave "JoãO").
 */
export function toTitleCase(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toLocaleUpperCase() + w.slice(1))
    .join(' ')
}

/** "João Araújo" → "João", "kostya" → "Kostya" */
export function firstName(name: string): string {
  return toTitleCase(name).split(/\s+/)[0]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** "quarta-feira, 9 de dezembro" in the business's language and timezone. */
export function formatEmailDate(iso: string, timezone = 'UTC', lang?: string | null) {
  return waDateTime(iso, timezone, waLang(lang)).date
}

/** "15:00" ("03:00 PM" in English) in the business's language and timezone. */
export function formatEmailTime(iso: string, timezone = 'UTC', lang?: string | null) {
  return waDateTime(iso, timezone, waLang(lang)).time
}

/**
 * WhatsApp message texts in the business's language (fork Duollab).
 *
 * The original templates were English-only. These follow the business's
 * notification_language (en/es/it/pt, default pt) and format dates/times in
 * that language and in the business's timezone. Plain text with WhatsApp
 * *bold*. Pure functions.
 */

export type WaLang = 'en' | 'es' | 'it' | 'pt'

const INTL: Record<WaLang, string> = { en: 'en-US', es: 'es-ES', it: 'it-IT', pt: 'pt-BR' }

export function waLang(lang: string | null | undefined): WaLang {
  return lang === 'en' || lang === 'es' || lang === 'it' || lang === 'pt' ? lang : 'pt'
}

/** "terça-feira, 9 de dezembro" / "às 15:00" pieces for a timestamp, in the business's zone. */
export function waDateTime(iso: string, timezone: string | null | undefined, lang: WaLang) {
  const tz = timezone || 'UTC'
  const d = new Date(iso)
  const date = new Intl.DateTimeFormat(INTL[lang], { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(d)
  const time = new Intl.DateTimeFormat(INTL[lang], { hour: '2-digit', minute: '2-digit', hour12: lang === 'en', timeZone: tz }).format(d)
  return { date, time }
}

interface Strings {
  hi: (n: string) => string
  confirmedTitle: string
  confirmedBody: string
  service: string
  when: (date: string, time: string) => string
  specialist: string
  address: string
  seeYou: (biz: string) => string
  reminderTitle: string
  reminderTomorrow: string
  reminderSoon: string
  thanksTitle: string
  thanksBody: (service: string) => string
  bookNext: string
  missTitle: (n: string) => string
  missBody: (biz: string) => string
  bookHere: string
  bdayTitle: (n: string) => string
  bdayBody: (biz: string) => string
  lowStockTitle: string
  lowStockBody: (qty: string, min: string) => string
  restock: string
  newBookingTitle: string
  client: string
  test: (biz: string) => string
}

const S: Record<WaLang, Strings> = {
  pt: {
    hi: (n) => `Olá, ${n}!`,
    confirmedTitle: '✅ *Agendamento confirmado*',
    confirmedBody: 'Seu horário está reservado:',
    service: 'Serviço',
    when: (d, t) => `${d}, às ${t}`,
    specialist: 'Profissional',
    address: 'Endereço',
    seeYou: (b) => `Até lá! — ${b}`,
    reminderTitle: '🔔 *Lembrete do seu horário*',
    reminderTomorrow: 'Seu horário é *amanhã*:',
    reminderSoon: 'Seu horário é *daqui a 1 hora*:',
    thanksTitle: '🙏 *Obrigado pela visita!*',
    thanksBody: (s) => `Foi um prazer te atender (${s}).`,
    bookNext: 'Agende o próximo horário:',
    missTitle: (n) => `👋 Sentimos sua falta, ${n}!`,
    missBody: (b) => `Faz um tempo desde a sua última visita. Estamos esperando por você! — ${b}`,
    bookHere: 'Agende por aqui:',
    bdayTitle: (n) => `🎂 *Feliz aniversário, ${n}!*`,
    bdayBody: (b) => `Toda a nossa equipe deseja um ótimo dia para você. — ${b}`,
    lowStockTitle: '⚠️ *Estoque baixo*',
    lowStockBody: (q, m) => `Restam ${q} (mínimo: ${m}).`,
    restock: 'Hora de repor.',
    newBookingTitle: '📅 *Novo agendamento*',
    client: 'Cliente',
    test: (b) => `✅ Teste de WhatsApp (${b}): as mensagens para os clientes vão sair deste número.`,
  },
  en: {
    hi: (n) => `Hi ${n}!`,
    confirmedTitle: '✅ *Booking confirmed*',
    confirmedBody: 'Your appointment is booked:',
    service: 'Service',
    when: (d, t) => `${d} at ${t}`,
    specialist: 'Specialist',
    address: 'Address',
    seeYou: (b) => `See you soon — ${b}`,
    reminderTitle: '🔔 *Appointment reminder*',
    reminderTomorrow: 'Your appointment is *tomorrow*:',
    reminderSoon: 'Your appointment is *in 1 hour*:',
    thanksTitle: '🙏 *Thank you for your visit!*',
    thanksBody: (s) => `It was a pleasure seeing you for ${s}.`,
    bookNext: 'Book your next appointment:',
    missTitle: (n) => `👋 We miss you, ${n}!`,
    missBody: (b) => `It's been a while since your last visit at ${b}.`,
    bookHere: 'Book here:',
    bdayTitle: (n) => `🎂 *Happy birthday, ${n}!*`,
    bdayBody: (b) => `Everyone at ${b} wishes you a wonderful day.`,
    lowStockTitle: '⚠️ *Low stock*',
    lowStockBody: (q, m) => `${q} left (minimum: ${m}).`,
    restock: 'Time to restock.',
    newBookingTitle: '📅 *New booking*',
    client: 'Client',
    test: (b) => `✅ WhatsApp test from ${b}: messages to clients will be sent from this number.`,
  },
  es: {
    hi: (n) => `¡Hola, ${n}!`,
    confirmedTitle: '✅ *Reserva confirmada*',
    confirmedBody: 'Tu cita está reservada:',
    service: 'Servicio',
    when: (d, t) => `${d}, a las ${t}`,
    specialist: 'Profesional',
    address: 'Dirección',
    seeYou: (b) => `¡Hasta pronto! — ${b}`,
    reminderTitle: '🔔 *Recordatorio de tu cita*',
    reminderTomorrow: 'Tu cita es *mañana*:',
    reminderSoon: 'Tu cita es *dentro de 1 hora*:',
    thanksTitle: '🙏 *¡Gracias por tu visita!*',
    thanksBody: (s) => `Fue un placer atenderte (${s}).`,
    bookNext: 'Reserva tu próxima cita:',
    missTitle: (n) => `👋 ¡Te extrañamos, ${n}!`,
    missBody: (b) => `Hace tiempo que no nos visitas en ${b}.`,
    bookHere: 'Reserva aquí:',
    bdayTitle: (n) => `🎂 *¡Feliz cumpleaños, ${n}!*`,
    bdayBody: (b) => `Todo el equipo de ${b} te desea un día estupendo.`,
    lowStockTitle: '⚠️ *Stock bajo*',
    lowStockBody: (q, m) => `Quedan ${q} (mínimo: ${m}).`,
    restock: 'Hora de reponer.',
    newBookingTitle: '📅 *Nueva reserva*',
    client: 'Cliente',
    test: (b) => `✅ Prueba de WhatsApp de ${b}: los mensajes a los clientes saldrán de este número.`,
  },
  it: {
    hi: (n) => `Ciao ${n}!`,
    confirmedTitle: '✅ *Prenotazione confermata*',
    confirmedBody: 'Il tuo appuntamento è prenotato:',
    service: 'Servizio',
    when: (d, t) => `${d} alle ${t}`,
    specialist: 'Professionista',
    address: 'Indirizzo',
    seeYou: (b) => `A presto! — ${b}`,
    reminderTitle: '🔔 *Promemoria appuntamento*',
    reminderTomorrow: 'Il tuo appuntamento è *domani*:',
    reminderSoon: 'Il tuo appuntamento è *tra 1 ora*:',
    thanksTitle: '🙏 *Grazie per la visita!*',
    thanksBody: (s) => `È stato un piacere (${s}).`,
    bookNext: 'Prenota il prossimo appuntamento:',
    missTitle: (n) => `👋 Ci manchi, ${n}!`,
    missBody: (b) => `È passato un po' dalla tua ultima visita da ${b}.`,
    bookHere: 'Prenota qui:',
    bdayTitle: (n) => `🎂 *Buon compleanno, ${n}!*`,
    bdayBody: (b) => `Tutto il team di ${b} ti augura una splendida giornata.`,
    lowStockTitle: '⚠️ *Scorte basse*',
    lowStockBody: (q, m) => `Ne restano ${q} (minimo: ${m}).`,
    restock: 'È ora di riordinare.',
    newBookingTitle: '📅 *Nuova prenotazione*',
    client: 'Cliente',
    test: (b) => `✅ Test WhatsApp di ${b}: i messaggi ai clienti partiranno da questo numero.`,
  },
}

const join = (lines: (string | false | null | undefined)[]) => lines.filter((l) => l !== false && l !== null && l !== undefined).join('\n')

interface Appt {
  clientName: string
  serviceName: string
  businessName: string
  startsAt: string
  timezone?: string | null
  employeeName?: string | null
  address?: string | null
}

export function waConfirmation(lang: WaLang, a: Appt): string {
  const s = S[lang]; const { date, time } = waDateTime(a.startsAt, a.timezone, lang)
  return join([
    s.confirmedTitle, '', s.hi(a.clientName), s.confirmedBody, '',
    `✂️ ${s.service}: ${a.serviceName}`,
    `📅 ${s.when(date, time)}`,
    a.employeeName && `👤 ${s.specialist}: ${a.employeeName}`,
    a.address && `📍 ${s.address}: ${a.address}`,
    '', s.seeYou(a.businessName),
  ])
}

export function waReminder(lang: WaLang, a: Appt & { oneHour?: boolean }): string {
  const s = S[lang]; const { date, time } = waDateTime(a.startsAt, a.timezone, lang)
  return join([
    s.reminderTitle, '', s.hi(a.clientName), a.oneHour ? s.reminderSoon : s.reminderTomorrow, '',
    `✂️ ${s.service}: ${a.serviceName}`,
    `📅 ${s.when(date, time)}`,
    a.employeeName && `👤 ${s.specialist}: ${a.employeeName}`,
    a.address && `📍 ${s.address}: ${a.address}`,
    '', s.seeYou(a.businessName),
  ])
}

export function waThankYou(lang: WaLang, o: { clientName: string; serviceName: string; businessName: string; bookingUrl?: string }): string {
  const s = S[lang]
  return join([
    s.thanksTitle, '', s.hi(o.clientName), s.thanksBody(o.serviceName),
    o.bookingUrl && '', o.bookingUrl && s.bookNext, o.bookingUrl,
    '', `— ${o.businessName}`,
  ])
}

export function waReactivation(lang: WaLang, o: { clientName: string; businessName: string; bookingUrl?: string }): string {
  const s = S[lang]
  return join([s.missTitle(o.clientName), '', s.missBody(o.businessName), o.bookingUrl && '', o.bookingUrl && s.bookHere, o.bookingUrl])
}

export function waBirthday(lang: WaLang, o: { clientName: string; businessName: string; bookingUrl?: string }): string {
  const s = S[lang]
  return join([s.bdayTitle(o.clientName), '', s.bdayBody(o.businessName), o.bookingUrl && '', o.bookingUrl && s.bookHere, o.bookingUrl])
}

export function waLowStock(lang: WaLang, o: { itemName: string; quantity: number; unit: string; threshold: number }): string {
  const s = S[lang]
  return join([s.lowStockTitle, '', `📦 ${o.itemName}`, s.lowStockBody(`${o.quantity} ${o.unit}`.trim(), `${o.threshold} ${o.unit}`.trim()), '', s.restock])
}

export function waOwnerNewBooking(lang: WaLang, a: Omit<Appt, 'businessName' | 'address'> & { clientPhone?: string | null }): string {
  const s = S[lang]; const { date, time } = waDateTime(a.startsAt, a.timezone, lang)
  return join([
    s.newBookingTitle, '',
    `👤 ${s.client}: ${a.clientName}${a.clientPhone ? ` (${a.clientPhone})` : ''}`,
    `✂️ ${s.service}: ${a.serviceName}`,
    `📅 ${s.when(date, time)}`,
    a.employeeName && `💈 ${s.specialist}: ${a.employeeName}`,
  ])
}

export function waTest(lang: WaLang, businessName: string): string {
  return S[lang].test(businessName)
}

// ─── Clube de assinatura: monthly charge with Pix "copia e cola" ─────────────
const CHARGE: Record<WaLang, { title: string; body: (plan: string, amount: string) => string; pay: string; thanks: (biz: string) => string }> = {
  pt: { title: '💈 *Mensalidade do clube*', body: (p, a) => `Sua mensalidade do plano *${p}* (${a}) está disponível.`, pay: 'Pague pelo Pix copia e cola abaixo:', thanks: (b) => `Obrigado! — ${b}` },
  en: { title: '💈 *Club membership*', body: (p, a) => `Your *${p}* membership (${a}) is due.`, pay: 'Pay with the Pix code below:', thanks: (b) => `Thank you! — ${b}` },
  es: { title: '💈 *Cuota del club*', body: (p, a) => `Tu cuota del plan *${p}* (${a}) está disponible.`, pay: 'Paga con el código Pix de abajo:', thanks: (b) => `¡Gracias! — ${b}` },
  it: { title: '💈 *Quota del club*', body: (p, a) => `La quota del piano *${p}* (${a}) è disponibile.`, pay: 'Paga con il codice Pix qui sotto:', thanks: (b) => `Grazie! — ${b}` },
}

/** Two messages: the text, then the Pix code alone (easy to copy on the phone). */
export function waSubscriptionCharge(lang: WaLang, o: { clientName: string; planName: string; amount: string; businessName: string; pixCode: string }): [string, string] {
  const s = S[lang], c = CHARGE[lang]
  return [join([c.title, '', s.hi(o.clientName), c.body(o.planName, o.amount), '', c.pay]) , o.pixCode]
}

export function waSubscriptionThanks(lang: WaLang, businessName: string): string {
  return CHARGE[lang].thanks(businessName)
}

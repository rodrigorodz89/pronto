import { afterEach, describe, expect, it, vi } from 'vitest'
import { sessionNameFor, stateOf, phoneOf, sendText, startPairing } from '@/lib/waha'
import { recipientDigits, sendWhatsAppMessage } from '@/lib/whatsapp'
import { waConfirmation, waDateTime, waLang, waLowStock, waOwnerNewBooking, waReminder, waThankYou } from '@/lib/wa-messages'

const BIZ = '4f1c2a9e-0b7d-4c3e-9a11-22b3c4d5e6f7'

describe('WAHA (fork Duollab)', () => {
  it('nome da sessão sai do id da barbearia, sem hífen', () => {
    expect(sessionNameFor(BIZ)).toBe('barbearia_4f1c2a9e0b7d4c3e9a1122b3c4d5e6f7')
    expect(sessionNameFor('ABC-def')).toBe('barbearia_abcdef')
  })

  it('estado e número da sessão', () => {
    expect(stateOf(null)).toBe('disconnected')
    expect(stateOf({ name: 'x', status: 'WORKING' })).toBe('connected')
    expect(stateOf({ name: 'x', status: 'SCAN_QR_CODE' })).toBe('connecting')
    expect(stateOf({ name: 'x', status: 'FAILED' })).toBe('disconnected')
    expect(phoneOf({ name: 'x', status: 'WORKING', me: { id: '5511999998888@c.us' } })).toBe('5511999998888')
    expect(phoneOf({ name: 'x', status: 'WORKING', me: { id: '5511999998888:12@s.whatsapp.net' } })).toBe('5511999998888')
    expect(phoneOf(null)).toBeNull()
  })

  it('destino: número brasileiro sem 55 ganha o 55', () => {
    expect(recipientDigits('(11) 99999-8888', 'BRL')).toBe('5511999998888')
    expect(recipientDigits('+55 11 99999-8888', 'BRL')).toBe('5511999998888')
    expect(recipientDigits(null, 'BRL')).toBe('')
  })
})

describe('envio pelo WAHA', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

  function fakeWaha(routes: Record<string, (body: unknown) => [number, unknown]>) {
    const calls: { path: string; body: unknown }[] = []
    vi.stubEnv('WAHA_URL', 'https://waha.test')
    vi.stubEnv('WAHA_API_KEY', 'k')
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
      const path = url.replace('https://waha.test', '')
      const body = init.body ? JSON.parse(String(init.body)) : null
      calls.push({ path, body })
      const key = Object.keys(routes).find((k) => path.startsWith(k))
      const [status, data] = key ? routes[key](body) : [404, { message: 'not found' }]
      return new Response(JSON.stringify(data), { status })
    }))
    return calls
  }

  it('usa o pn do check-exists (9º dígito / @lid)', async () => {
    const calls = fakeWaha({
      '/api/contacts/check-exists': () => [200, { numberExists: true, chatId: '123@lid', pn: '551199998888@c.us' }],
      '/api/sendText': () => [201, { id: 'm1' }],
    })
    expect(await sendText('s', '5511999998888', 'oi')).toEqual({ ok: true })
    expect(calls.at(-1)).toEqual({ path: '/api/sendText', body: { session: 's', chatId: '551199998888@c.us', text: 'oi', linkPreview: true } })
  })

  it('número sem WhatsApp não envia', async () => {
    const calls = fakeWaha({ '/api/contacts/check-exists': () => [200, { numberExists: false }] })
    expect(await sendText('s', '5511999998888', 'oi')).toEqual({ ok: false, reason: 'no_whatsapp' })
    expect(calls.some((c) => c.path === '/api/sendText')).toBe(false)
  })

  it('sessão que não existe = não conectado', async () => {
    fakeWaha({})
    expect(await sendText('s', '5511999998888', 'oi')).toEqual({ ok: false, reason: 'not_connected' })
  })

  it('sendWhatsAppMessage usa a sessão da própria barbearia e nunca lança erro', async () => {
    const name = sessionNameFor(BIZ)
    const calls = fakeWaha({
      [`/api/sessions/${name}`]: () => [200, { name, status: 'WORKING' }],
      '/api/contacts/check-exists': () => [200, { numberExists: true, chatId: '5511999998888@c.us' }],
      '/api/sendText': () => [201, {}],
    })
    expect(await sendWhatsAppMessage({ id: BIZ, currency: 'BRL' }, '(11) 99999-8888', 'oi')).toEqual({ ok: true, via: 'waha' })
    expect(calls.find((c) => c.path === '/api/sendText')?.body).toMatchObject({ session: name, chatId: '5511999998888@c.us' })
    expect(await sendWhatsAppMessage({ id: BIZ }, '', 'oi')).toEqual({ ok: false, reason: 'no_phone' })
    expect(await sendWhatsAppMessage(null, '11999998888', 'oi')).toEqual({ ok: false, reason: 'not_connected' })
  })

  it('sem sessão e sem Meta: não conectado (não cai em número de outra empresa)', async () => {
    vi.stubEnv('META_WHATSAPP_PHONE_NUMBER_ID', '')
    vi.stubEnv('META_WHATSAPP_ACCESS_TOKEN', '')
    const calls = fakeWaha({})
    const other = '00000000-0000-0000-0000-000000000001'
    expect(await sendWhatsAppMessage({ id: other, currency: 'BRL' }, '11999998888', 'oi')).toEqual({ ok: false, reason: 'not_connected' })
    expect(calls.every((c) => c.path.includes(sessionNameFor(other)))).toBe(true)
  })

  it('código de pareamento sai com hífen no meio', async () => {
    fakeWaha({
      '/api/sessions/s': () => [200, { name: 's', status: 'SCAN_QR_CODE' }],
      '/api/s/auth/request-code': (b) => [200, { code: (b as { phoneNumber: string }).phoneNumber === '5511999998888' ? 'ABCD1234' : 'x' }],
    })
    expect(await startPairing('s', 'Barbearia', '5511999998888')).toEqual({ state: 'connecting', code: 'ABCD-1234' })
  })
})

describe('textos das mensagens', () => {
  const appt = {
    clientName: 'João', serviceName: 'Corte', businessName: 'Barbearia do Zé',
    startsAt: '2026-12-09T18:00:00Z', timezone: 'America/Sao_Paulo', employeeName: 'Rafael', address: 'Rua A, 10',
  }

  it('língua padrão é português', () => {
    expect(waLang(null)).toBe('pt')
    expect(waLang('ru')).toBe('pt')
    expect(waLang('es')).toBe('es')
  })

  it('data e hora no fuso da barbearia, 24 h em pt', () => {
    expect(waDateTime(appt.startsAt, appt.timezone, 'pt')).toEqual({ date: 'quarta-feira, 9 de dezembro', time: '15:00' })
    expect(waDateTime(appt.startsAt, appt.timezone, 'en').time).toBe('03:00 PM')
  })

  it('confirmação em português com todos os dados', () => {
    const m = waConfirmation('pt', appt)
    expect(m).toContain('*Agendamento confirmado*')
    expect(m).toContain('Olá, João!')
    expect(m).toContain('Serviço: Corte')
    expect(m).toContain('quarta-feira, 9 de dezembro, às 15:00')
    expect(m).toContain('Profissional: Rafael')
    expect(m).toContain('Endereço: Rua A, 10')
    expect(m).toContain('Barbearia do Zé')
  })

  it('campos opcionais somem sem deixar linha vazia sobrando', () => {
    const m = waConfirmation('pt', { ...appt, employeeName: null, address: null })
    expect(m).not.toContain('Profissional')
    expect(m).not.toContain('Endereço')
    expect(m).not.toMatch(/\n\n\n/)
  })

  it('lembrete de 1 hora, agradecimento, estoque e aviso ao dono', () => {
    expect(waReminder('pt', { ...appt, oneHour: true })).toContain('daqui a 1 hora')
    expect(waReminder('pt', appt)).toContain('*amanhã*')
    expect(waThankYou('pt', { clientName: 'João', serviceName: 'Corte', businessName: 'Zé', bookingUrl: 'https://x/book/ze' })).toContain('https://x/book/ze')
    expect(waThankYou('pt', { clientName: 'João', serviceName: 'Corte', businessName: 'Zé' })).not.toContain('Agende o próximo')
    expect(waLowStock('pt', { itemName: 'Pomada', quantity: 2, unit: 'un', threshold: 5 })).toContain('Restam 2 un (mínimo: 5 un).')
    expect(waOwnerNewBooking('pt', { ...appt, clientPhone: '11999998888' })).toContain('Cliente: João (11999998888)')
  })
})

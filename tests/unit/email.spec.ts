import { beforeEach, describe, expect, it, vi } from 'vitest'

const sent: { subject: string; html: string }[] = []
vi.mock('@/lib/mailer', () => ({
  getFromAddress: (n: string) => `${n} <agenda@test>`,
  sendMail: vi.fn(async (m: { subject: string; html: string }) => { sent.push(m) }),
}))

import { firstName, formatEmailDate, formatEmailTime, sendBookingConfirmation, sendLowStockAlert, sendReminder, toTitleCase } from '@/lib/email'

const ISO = '2026-12-09T18:00:00Z'
const TZ = 'America/Sao_Paulo'

describe('e-mails (fork Duollab)', () => {
  beforeEach(() => { sent.length = 0 })

  it('nome com acento não ganha maiúscula no meio', () => {
    expect(toTitleCase('JOÃO ARAÚJO')).toBe('João Araújo')
    expect(toTitleCase('maria da conceição')).toBe('Maria Da Conceição')
    expect(firstName('  joão  araújo ')).toBe('João')
  })

  it('data e hora no idioma e no fuso da barbearia (português por padrão)', () => {
    expect(formatEmailDate(ISO, TZ)).toBe('quarta-feira, 9 de dezembro')
    expect(formatEmailTime(ISO, TZ)).toBe('15:00')
    expect(formatEmailDate(ISO, TZ, 'es')).toBe('miércoles, 9 de diciembre')
    expect(formatEmailDate(ISO, TZ, 'en')).toBe('Wednesday, December 9')
  })

  it('confirmação em português, com dados escapados', async () => {
    await sendBookingConfirmation({
      lang: 'pt', to: 'c@test', clientName: 'JOÃO araújo', businessName: 'Barbearia <Zé>',
      serviceName: 'Corte', date: formatEmailDate(ISO, TZ), time: '15:00', employeeName: 'Rafael',
    })
    const m = sent[0]
    expect(m.subject).toBe('Agendamento confirmado — Corte às 15:00')
    expect(m.html).toContain('<html lang="pt-BR">')
    expect(m.html).toContain('Olá, João! Seu horário está confirmado.')
    expect(m.html).toContain('Quarta-feira, 9 de dezembro')
    expect(m.html).toContain('Profissional')
    expect(m.html).toContain('Barbearia &lt;Zé&gt;')
    expect(m.html).not.toContain('<Zé>')
  })

  it('lembrete de 1 hora e idioma desconhecido cai em português', async () => {
    await sendReminder({ lang: 'ru', to: 'c@test', clientName: 'Ana', businessName: 'B', serviceName: 'Barba', date: 'x', time: '10:00', isOneHour: true })
    expect(sent[0].subject).toBe('Lembrete: Barba daqui a 1 hora, às 10:00')
  })

  it('estoque baixo em italiano', async () => {
    await sendLowStockAlert({ lang: 'it', to: 'o@test', businessName: 'B', items: [{ name: 'Pomata', quantity: 2, unit: 'pz', threshold: 5 }] })
    expect(sent[0].subject).toBe('Scorte basse — 1 articolo in esaurimento')
    expect(sent[0].html).toContain('2 pz (minimo: 5 pz)')
  })
})

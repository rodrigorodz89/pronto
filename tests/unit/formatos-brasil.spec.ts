import { describe, expect, it } from 'vitest'
import { currencyLocale, formatCurrency, formatDate, formatInBusinessTimezone } from '@/lib/utils'

// Intl usa espaço não separável entre "R$" e o número; normalizamos para comparar.
const plano = (s: string) => s.replace(/ | /g, ' ')

describe('formatos brasileiros (fork Duollab)', () => {
  it('BRL sai no padrão brasileiro', () => {
    expect(plano(formatCurrency(45, 'BRL'))).toBe('R$ 45')
    expect(plano(formatCurrency(45.9, 'BRL'))).toBe('R$ 45,9')
    expect(plano(formatCurrency(1234.5, 'BRL'))).toBe('R$ 1.234,5')
  })

  it('outras moedas mantêm o padrão original', () => {
    expect(currencyLocale('USD')).toBe('en-US')
    expect(formatCurrency(45, 'USD')).toBe('$45')
  })

  it('datas e horas saem em português e 24h', () => {
    const iso = '2026-12-09T13:00:00Z' // 10:00 em São Paulo
    expect(formatInBusinessTimezone(iso, 'America/Sao_Paulo')).toBe('9 de dez. de 2026')
    expect(formatInBusinessTimezone(iso, 'America/Sao_Paulo', 'time')).toBe('10:00')
    expect(formatDate(new Date(2026, 11, 9))).toBe('9 de dez. de 2026')
  })

  it('quem passa o idioma continua recebendo o que pediu', () => {
    expect(formatInBusinessTimezone('2026-12-09T13:00:00Z', 'UTC', 'date', 'en-US')).toBe('Dec 9, 2026')
  })
})

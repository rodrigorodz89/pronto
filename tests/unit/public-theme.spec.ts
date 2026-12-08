import { describe, expect, it } from 'vitest'
import { accentColors, addDaysIso, dowOfIso, whatsappNumber, zonedNow } from '@/lib/public-theme'

describe('página pública (fork Duollab)', () => {
  it('cor de destaque: a da marca quando aparece no escuro, senão verde', () => {
    expect(accentColors(null).accent).toBe('#22C55E')
    expect(accentColors('#2D2926').accent).toBe('#22C55E') // padrão antigo do Pronto
    expect(accentColors('#000000').accent).toBe('#22C55E') // escura demais
    expect(accentColors('#E11D48').accent).toBe('#e11d48')
    expect(accentColors('lixo').accent).toBe('#22C55E')
  })

  it('texto sobre a cor de destaque tem contraste', () => {
    expect(accentColors(null).onAccent).toBe('#0B0C0E') // verde claro → texto escuro
    expect(accentColors('#1D4ED8').onAccent).toBe('#FFFFFF') // azul forte → texto branco
  })

  it('"agora" no fuso da barbearia, não no do visitante', () => {
    const instante = new Date('2026-12-10T02:30:00Z') // 23:30 do dia 9 em São Paulo
    expect(zonedNow('America/Sao_Paulo', instante)).toEqual({ iso: '2026-12-09', dow: 3, minutes: 23 * 60 + 30 })
    expect(zonedNow('UTC', instante).iso).toBe('2026-12-10')
    expect(zonedNow('Fuso/Inexistente', instante).iso).toBe('2026-12-10')
  })

  it('contas de data sem depender do fuso da máquina', () => {
    expect(dowOfIso('2026-12-07')).toBe(1)
    expect(addDaysIso('2026-12-30', 3)).toBe('2027-01-02')
  })

  it('WhatsApp ganha o 55 quando o número brasileiro vem sem código do país', () => {
    expect(whatsappNumber('(11) 99999-8888', 'BRL')).toBe('5511999998888')
    expect(whatsappNumber('+55 11 99999-8888', 'BRL')).toBe('5511999998888')
    expect(whatsappNumber('+1 415 555 0100', 'USD')).toBe('14155550100')
  })
})

import { describe, expect, it } from 'vitest'
import { buildReport, dayInZone, periodRange, zonedDayStart, type ReportTx } from '@/lib/reports'

const tz = 'America/Sao_Paulo'
const tx = (o: Partial<ReportTx>): ReportTx => ({
  id: Math.random().toString(36), amount: 0, payment_method: 'cash', items: [], created_at: '2026-12-05T15:00:00Z',
  client_id: null, employee_id: null, commission_base: null, commission_amount: 0, ...o,
})

describe('relatórios (fork Duollab)', () => {
  it('dia e início do dia no fuso da barbearia', () => {
    expect(dayInZone('2026-12-06T01:30:00Z', tz)).toBe('2026-12-05')
    expect(zonedDayStart('2026-12-05', tz).toISOString()).toBe('2026-12-05T03:00:00.000Z')
  })

  it('períodos', () => {
    expect(periodRange('7d', '2026-12-07')).toEqual({ from: '2026-12-01', to: '2026-12-07' })
    expect(periodRange('month', '2026-12-07')).toEqual({ from: '2026-12-01', to: '2026-12-07' })
    expect(periodRange('lastMonth', '2026-01-15')).toEqual({ from: '2025-12-01', to: '2025-12-31' })
    expect(periodRange('custom', '2026-12-07', '2026-11-20', '2026-11-10')).toEqual({ from: '2026-11-10', to: '2026-11-20' })
    expect(periodRange('custom', '2026-12-07', 'x', '2026-11-10')).toEqual({ from: '2026-11-08', to: '2026-12-07' })
  })

  it('soma receita, comissão, serviços, formas de pagamento e clientes', () => {
    const r = buildReport([
      tx({ amount: 70, payment_method: 'pix', employee_id: 'e1', commission_amount: 28, client_id: 'c1', client_name: 'Ana', items: [{ name: 'Corte', price: 45, qty: 1 }, { name: 'Barba', price: 25, qty: 1 }] }),
      tx({ amount: 45, payment_method: 'cash', employee_id: 'e1', commission_amount: 18, items: [{ name: 'Corte', price: 45, qty: 1 }], created_at: '2026-12-06T02:00:00Z' }),
      // uso da assinatura: venda de R$ 0, comissão sobre o preço do serviço
      tx({ amount: 0, payment_method: 'subscription', employee_id: 'e2', commission_base: 45, commission_amount: 22.5, client_id: 'c1', client_name: 'Ana', items: [{ name: 'Corte', price: 45, qty: 1 }] }),
      // mensalidade do clube: entra na receita, não é atendimento
      tx({ amount: 150, payment_method: 'pix', client_id: 'c1', client_name: 'Ana', items: [{ name: 'Mensalidade', price: 150, qty: 1, kind: 'club_fee' }], created_at: '2026-12-06T15:00:00Z' }),
    ], [{ id: 'e1', name: 'João' }, { id: 'e2', name: 'Pedro' }], { timezone: tz, from: '2026-12-05', to: '2026-12-06', noEmployee: 'Sem barbeiro', walkIn: 'Avulso' })

    expect(r.totals).toEqual({ revenue: 265, sales: 4, avgTicket: 88.33, commission: 68.5, clubRevenue: 150, subscriptionUses: 1 })
    expect(r.byDay).toEqual([{ day: '2026-12-05', revenue: 115 }, { day: '2026-12-06', revenue: 150 }])
    expect(r.byEmployee).toEqual([
      { id: 'e1', name: 'João', sales: 2, base: 115, commission: 46 },
      { id: 'e2', name: 'Pedro', sales: 1, base: 45, commission: 22.5 },
    ])
    expect(r.byService[0]).toEqual({ name: 'Corte', qty: 3, revenue: 135 })
    expect(r.byMethod[0]).toEqual({ method: 'pix', count: 2, total: 220 })
    expect(r.topClients).toEqual([{ id: 'c1', name: 'Ana', visits: 2, total: 220 }])
  })
})

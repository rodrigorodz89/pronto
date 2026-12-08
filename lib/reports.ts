/**
 * Relatórios (fork Duollab): pure aggregation of the sales of a period.
 * Kept free of I/O so it can be unit-tested; the page only fetches and renders.
 */

export interface ReportTx {
  id: string
  amount: number
  payment_method: string
  items: unknown
  created_at: string
  client_id: string | null
  employee_id: string | null
  commission_base: number | null
  commission_amount: number | null
  client_name?: string | null
}

export interface ReportItem { service_id?: string; name?: string; price?: number; qty?: number; kind?: string }

export interface Report {
  totals: { revenue: number; sales: number; avgTicket: number; commission: number; clubRevenue: number; subscriptionUses: number }
  byDay: { day: string; revenue: number }[]
  byEmployee: { id: string | null; name: string; sales: number; base: number; commission: number }[]
  byService: { name: string; qty: number; revenue: number }[]
  byMethod: { method: string; count: number; total: number }[]
  topClients: { id: string; name: string; visits: number; total: number }[]
}

const round2 = (n: number) => Math.round(n * 100) / 100
export const CLUB_FEE = 'club_fee'
const itemsOf = (items: unknown): ReportItem[] => (Array.isArray(items) ? (items as ReportItem[]) : [])
export const isClubFee = (items: unknown) => itemsOf(items).some((i) => i?.kind === CLUB_FEE)

/** Calendar day (YYYY-MM-DD) of an instant in a timezone. */
export function dayInZone(iso: string | Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso))
}

/** UTC instant of 00:00 of `day` (YYYY-MM-DD) in `timezone`. */
export function zonedDayStart(day: string, timezone: string): Date {
  const guess = new Date(`${day}T00:00:00Z`)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(guess)
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0)
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'))
  return new Date(guess.getTime() - (asUtc - guess.getTime()))
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export type PeriodKey = '7d' | '30d' | 'month' | 'lastMonth' | '3m' | 'custom'
export const PERIODS: PeriodKey[] = ['7d', '30d', 'month', 'lastMonth', '3m']

/** First and last day (inclusive) of a period, in the business's calendar. */
export function periodRange(period: PeriodKey, today: string, from?: string, to?: string): { from: string; to: string } {
  const ok = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
  if (period === 'custom' && ok(from) && ok(to)) return from! <= to! ? { from: from!, to: to! } : { from: to!, to: from! }
  const [y, m] = today.split('-').map(Number)
  const first = (yy: number, mm: number) => new Date(Date.UTC(yy, mm - 1, 1)).toISOString().slice(0, 10)
  switch (period) {
    case '7d': return { from: addDays(today, -6), to: today }
    case 'month': return { from: first(y, m), to: today }
    case 'lastMonth': return { from: first(y, m - 1), to: addDays(first(y, m), -1) }
    case '3m': return { from: addDays(today, -89), to: today }
    default: return { from: addDays(today, -29), to: today }
  }
}

export function buildReport(
  txs: ReportTx[],
  employees: { id: string; name: string }[],
  opts: { timezone: string; from: string; to: string; noEmployee: string; walkIn: string },
): Report {
  const empName = new Map(employees.map((e) => [e.id, e.name]))
  const days = new Map<string, number>()
  for (let d = opts.from; d <= opts.to; d = addDays(d, 1)) days.set(d, 0)
  const emp = new Map<string, Report['byEmployee'][number]>()
  const svc = new Map<string, Report['byService'][number]>()
  const met = new Map<string, Report['byMethod'][number]>()
  const cli = new Map<string, Report['topClients'][number]>()
  const totals = { revenue: 0, sales: 0, avgTicket: 0, commission: 0, clubRevenue: 0, subscriptionUses: 0 }
  let paid = 0

  for (const tx of txs) {
    const amount = Number(tx.amount) || 0
    const fee = isClubFee(tx.items)
    totals.revenue += amount
    totals.sales += 1
    totals.commission += Number(tx.commission_amount) || 0
    if (fee) totals.clubRevenue += amount
    if (tx.payment_method === 'subscription') totals.subscriptionUses += 1
    if (amount > 0) paid += 1

    const day = dayInZone(tx.created_at, opts.timezone)
    if (days.has(day)) days.set(day, (days.get(day) ?? 0) + amount)

    const m = met.get(tx.payment_method) ?? { method: tx.payment_method, count: 0, total: 0 }
    m.count += 1; m.total += amount; met.set(tx.payment_method, m)

    if (!fee) {
      const key = tx.employee_id ?? ''
      const e = emp.get(key) ?? { id: tx.employee_id, name: tx.employee_id ? empName.get(tx.employee_id) ?? '—' : opts.noEmployee, sales: 0, base: 0, commission: 0 }
      e.sales += 1
      e.base += tx.commission_base != null ? Number(tx.commission_base) : amount
      e.commission += Number(tx.commission_amount) || 0
      emp.set(key, e)

      for (const i of itemsOf(tx.items)) {
        const name = (i?.name ?? '').trim()
        if (!name) continue
        const qty = Number(i.qty) || 1
        const s = svc.get(name) ?? { name, qty: 0, revenue: 0 }
        s.qty += qty; s.revenue += (Number(i.price) || 0) * qty; svc.set(name, s)
      }
    }

    if (tx.client_id) {
      const c = cli.get(tx.client_id) ?? { id: tx.client_id, name: tx.client_name ?? opts.walkIn, visits: 0, total: 0 }
      if (!fee) c.visits += 1
      c.total += amount; cli.set(tx.client_id, c)
    }
  }

  totals.avgTicket = paid ? totals.revenue / paid : 0
  for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] = round2(totals[k])
  const fix = <T extends Record<string, unknown>>(rows: T[], keys: (keyof T)[]) =>
    rows.map((r) => { const o = { ...r }; for (const k of keys) (o[k] as number) = round2(o[k] as number); return o })

  return {
    totals,
    byDay: [...days].map(([day, revenue]) => ({ day, revenue: round2(revenue) })),
    byEmployee: fix([...emp.values()], ['base', 'commission']).sort((a, b) => b.base - a.base),
    byService: fix([...svc.values()], ['revenue']).sort((a, b) => b.revenue - a.revenue || b.qty - a.qty).slice(0, 12),
    byMethod: fix([...met.values()], ['total']).sort((a, b) => b.total - a.total || b.count - a.count),
    topClients: fix([...cli.values()], ['total']).sort((a, b) => b.total - a.total || b.visits - a.visits).slice(0, 10),
  }
}

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Header } from '@/components/layout/header'
import { getAuthUser } from '@/lib/auth-user'
import { getBusinessForOwner } from '@/lib/business'
import { formatCurrency } from '@/lib/utils'
import { addDays, buildReport, dayInZone, periodRange, zonedDayStart, PERIODS, type PeriodKey, type ReportTx } from '@/lib/reports'

// Relatórios (fork Duollab): revenue, commissions per barber, services,
// payment methods and best clients of a period.
const card = 'bg-white rounded-xl border border-gray-200 p-5'
const th = 'px-3 py-2 font-medium'
const PAGE = 1000
const MAX_ROWS = 20000

export default async function ReportsPage(props: { searchParams: Promise<{ period?: string; from?: string; to?: string }> }) {
  const sp = await props.searchParams
  const user = await getAuthUser()
  const business = await getBusinessForOwner(user!.id)
  if (!business) redirect('/onboarding')
  const supabase = await createClient()
  const t = await getTranslations('reports')
  const tm = await getTranslations('transactions')

  const tz = business.timezone || 'America/Sao_Paulo'
  const currency = business.currency || 'BRL'
  const money = (v: number) => formatCurrency(v, currency)
  const today = dayInZone(new Date(), tz)
  const period: PeriodKey = sp.period === 'custom' || (PERIODS as string[]).includes(sp.period ?? '') ? (sp.period as PeriodKey) : '30d'
  const range = periodRange(period, today, sp.from, sp.to)
  const start = zonedDayStart(range.from, tz).toISOString()
  const end = zonedDayStart(addDays(range.to, 1), tz).toISOString()

  const rows: ReportTx[] = []
  for (let offset = 0; offset < MAX_ROWS; offset += PAGE) {
    const { data } = await supabase
      .from('transactions')
      .select('id, amount, payment_method, items, created_at, client_id, employee_id, commission_base, commission_amount, clients(name)')
      .eq('business_id', business.id).eq('status', 'completed')
      .gte('created_at', start).lt('created_at', end)
      .order('created_at').range(offset, offset + PAGE - 1)
    for (const r of data ?? []) rows.push({ ...r, client_name: (r.clients as unknown as { name: string } | null)?.name ?? null })
    if (!data || data.length < PAGE) break
  }
  const { data: employees } = await supabase.from('employees').select('id, name, commission_pct').eq('business_id', business.id)

  const report = buildReport(rows, employees ?? [], { timezone: tz, from: range.from, to: range.to, noEmployee: t('noEmployee'), walkIn: tm('walkIn') })
  const pctOf = new Map((employees ?? []).map((e) => [e.id, Number(e.commission_pct ?? 0)]))
  const maxDay = Math.max(1, ...report.byDay.map((d) => d.revenue))
  const br = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
  const methodLabel = (m: string) => (['cash', 'card', 'transfer', 'online', 'pix', 'subscription'].includes(m) ? tm(`paymentMethods.${m}`) : m)
  const empty = rows.length === 0

  const kpis = [
    { label: t('kpi.revenue'), value: money(report.totals.revenue) },
    { label: t('kpi.sales'), value: String(report.totals.sales) },
    { label: t('kpi.avgTicket'), value: money(report.totals.avgTicket) },
    { label: t('kpi.commission'), value: money(report.totals.commission) },
    { label: t('kpi.net'), value: money(report.totals.revenue - report.totals.commission) },
    { label: t('kpi.club'), value: money(report.totals.clubRevenue), hint: t('kpi.clubUses', { n: report.totals.subscriptionUses }) },
  ]

  return (
    <>
      <Header title={t('title')} />
      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 max-w-6xl">
        {/* Período */}
        <div className={`${card} flex flex-wrap items-end gap-3`}>
          <div className="flex flex-wrap gap-1.5">
            {PERIODS.map((p) => (
              <Link key={p} href={`/relatorios?period=${p}`} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${period === p ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {t(`periods.${p}`)}
              </Link>
            ))}
          </div>
          <form action="/relatorios" className="flex flex-wrap items-end gap-2 md:ml-auto">
            <input type="hidden" name="period" value="custom" />
            <label className="text-xs font-medium text-gray-500">{t('from')}
              <input type="date" name="from" defaultValue={range.from} max={today} className="mt-1 block border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
            </label>
            <label className="text-xs font-medium text-gray-500">{t('to')}
              <input type="date" name="to" defaultValue={range.to} max={today} className="mt-1 block border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
            </label>
            <button type="submit" className={`rounded-lg px-3 py-1.5 text-sm font-medium ${period === 'custom' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{t('apply')}</button>
          </form>
        </div>

        {/* Indicadores */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {kpis.map((k) => (
            <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="text-xs text-gray-500">{k.label}</div>
              <div className="mt-1 text-lg font-bold text-gray-900 tabular-nums">{k.value}</div>
              {k.hint && <div className="text-[11px] text-gray-400">{k.hint}</div>}
            </div>
          ))}
        </div>

        {empty ? (
          <div className={`${card} py-14 text-center text-sm text-gray-500`}>{t('empty')}</div>
        ) : (
          <>
            {/* Receita por dia */}
            <section className={card}>
              <h2 className="text-sm font-semibold text-gray-900 mb-4">{t('byDay.title')}</h2>
              <div className="flex items-end gap-[2px] h-40">
                {report.byDay.map((d) => (
                  <div key={d.day} className="group relative flex-1 h-full flex items-end" title={`${br(d.day)} · ${money(d.revenue)}`}>
                    <div className="w-full rounded-t bg-blue-600" style={{ height: `${d.revenue > 0 ? Math.max(3, (d.revenue / maxDay) * 100) : 0}%`, minHeight: d.revenue > 0 ? 2 : 0 }} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-gray-400">
                <span>{br(range.from)}</span>
                <span>{t('byDay.best', { value: money(maxDay === 1 && report.totals.revenue === 0 ? 0 : maxDay) })}</span>
                <span>{br(range.to)}</span>
              </div>
            </section>

            {/* Comissões */}
            <section className={card}>
              <h2 className="text-sm font-semibold text-gray-900">{t('commission.title')}</h2>
              <p className="text-xs text-gray-500 mb-3">{t('commission.hint')}</p>
              <div className="overflow-x-auto -mx-5">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase">
                      <th className={`${th} text-left pl-5`}>{t('commission.barber')}</th>
                      <th className={`${th} text-right`}>{t('commission.sales')}</th>
                      <th className={`${th} text-right`}>{t('commission.base')}</th>
                      <th className={`${th} text-right`}>{t('commission.pct')}</th>
                      <th className={`${th} text-right`}>{t('commission.amount')}</th>
                      <th className={`${th} text-right pr-5`}>{t('commission.house')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byEmployee.map((e) => (
                      <tr key={e.id ?? 'none'} className="border-b border-gray-100 last:border-0">
                        <td className="px-3 py-2.5 pl-5 font-medium text-gray-900">{e.name}</td>
                        <td className="px-3 py-2.5 text-right text-gray-600 tabular-nums">{e.sales}</td>
                        <td className="px-3 py-2.5 text-right text-gray-600 tabular-nums">{money(e.base)}</td>
                        <td className="px-3 py-2.5 text-right text-gray-600 tabular-nums">{e.id ? `${(pctOf.get(e.id) ?? 0).toLocaleString('pt-BR')}%` : '—'}</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-gray-900 tabular-nums">{money(e.commission)}</td>
                        <td className="px-3 py-2.5 pr-5 text-right text-gray-600 tabular-nums">{money(e.base - e.commission)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-gray-200 text-sm font-semibold text-gray-900">
                      <td className="px-3 py-2.5 pl-5">{t('commission.total')}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{report.byEmployee.reduce((a, e) => a + e.sales, 0)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{money(report.byEmployee.reduce((a, e) => a + e.base, 0))}</td>
                      <td />
                      <td className="px-3 py-2.5 text-right tabular-nums">{money(report.totals.commission)}</td>
                      <td className="px-3 py-2.5 pr-5 text-right tabular-nums">{money(report.byEmployee.reduce((a, e) => a + e.base - e.commission, 0))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            <div className="grid lg:grid-cols-2 gap-5">
              {/* Serviços */}
              <section className={card}>
                <h2 className="text-sm font-semibold text-gray-900 mb-3">{t('services.title')}</h2>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-500 uppercase border-b border-gray-100">
                      <th className="py-2 text-left font-medium">{t('services.name')}</th>
                      <th className="py-2 text-right font-medium">{t('services.qty')}</th>
                      <th className="py-2 text-right font-medium">{t('services.revenue')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byService.map((s) => (
                      <tr key={s.name} className="border-b border-gray-100 last:border-0">
                        <td className="py-2 text-gray-900">{s.name}</td>
                        <td className="py-2 text-right text-gray-600 tabular-nums">{s.qty}</td>
                        <td className="py-2 text-right font-medium text-gray-900 tabular-nums">{money(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <div className="space-y-5">
                {/* Formas de pagamento */}
                <section className={card}>
                  <h2 className="text-sm font-semibold text-gray-900 mb-3">{t('methods.title')}</h2>
                  <div className="space-y-2.5">
                    {report.byMethod.map((m) => (
                      <div key={m.method}>
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="text-gray-900">{methodLabel(m.method)} <span className="text-xs text-gray-400">· {t('methods.count', { n: m.count })}</span></span>
                          <span className="font-medium text-gray-900 tabular-nums">{money(m.total)}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                          <div className="h-1.5 rounded-full bg-blue-600" style={{ width: `${report.totals.revenue > 0 ? (m.total / report.totals.revenue) * 100 : 0}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Melhores clientes */}
                <section className={card}>
                  <h2 className="text-sm font-semibold text-gray-900 mb-3">{t('clients.title')}</h2>
                  {report.topClients.length === 0 ? (
                    <p className="text-sm text-gray-500">{t('clients.empty')}</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-xs text-gray-500 uppercase border-b border-gray-100">
                          <th className="py-2 text-left font-medium">{t('clients.name')}</th>
                          <th className="py-2 text-right font-medium">{t('clients.visits')}</th>
                          <th className="py-2 text-right font-medium">{t('clients.total')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.topClients.map((c) => (
                          <tr key={c.id} className="border-b border-gray-100 last:border-0">
                            <td className="py-2"><Link href={`/crm/${c.id}`} className="text-gray-900 hover:text-blue-600">{c.name}</Link></td>
                            <td className="py-2 text-right text-gray-600 tabular-nums">{c.visits}</td>
                            <td className="py-2 text-right font-medium text-gray-900 tabular-nums">{money(c.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </>
  )
}

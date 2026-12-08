'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Crown, Gift, Loader2, Pencil, Plus, Send, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { CLUB_FEE } from '@/lib/reports'

export interface PlanRow { id: string; name: string; price: number; uses_per_month: number | null; service_ids: string[]; description: string | null; is_active: boolean }
export interface SubRow {
  id: string; clientId: string; planId: string; status: 'active' | 'overdue'
  periodStart: string; nextCharge: string; lastChargeSent: string | null
  clientName: string; hasPhone: boolean; planName: string; price: number; limit: number | null; used: number
}
interface Props {
  businessId: string
  currency: string
  /** today in the business timezone (YYYY-MM-DD), computed on the server */
  today: string
  hasPix: boolean
  loyalty: { enabled: boolean; visits: number; reward: string }
  plans: PlanRow[]
  subs: SubRow[]
  clients: { id: string; name: string; phone: string | null }[]
  services: { id: string; name: string }[]
}

const input = 'w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
const card = 'bg-white rounded-xl border border-gray-200 p-5'
const plusMonth = (iso: string) => { const d = new Date(iso + 'T12:00:00'); d.setMonth(d.getMonth() + 1); return d.toISOString().slice(0, 10) }
const br = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR')

export function ClubView({ businessId, currency, today: todayStr, hasPix, loyalty: initLoyalty, plans, subs, clients, services }: Props) {
  const t = useTranslations('club')
  const supabase = createClient()
  const router = useRouter()
  const money = (v: number) => formatCurrency(v, currency)
  const today = () => todayStr

  // ── Fidelidade ──
  const [loyalty, setLoyalty] = useState(initLoyalty)
  const [loyaltySaved, setLoyaltySaved] = useState(false)
  async function saveLoyalty() {
    const visits = Math.min(50, Math.max(2, Math.round(Number(loyalty.visits) || 10)))
    const reward = loyalty.reward.trim().slice(0, 80) || t('loyalty.defaultReward')
    await supabase.from('businesses').update({ loyalty_enabled: loyalty.enabled, loyalty_visits: visits, loyalty_reward: reward }).eq('id', businessId)
    setLoyalty((l) => ({ ...l, visits, reward }))
    setLoyaltySaved(true); setTimeout(() => setLoyaltySaved(false), 2000)
    router.refresh()
  }

  // ── Planos ──
  const emptyPlan = { name: '', price: '', uses: '', service_ids: [] as string[], description: '' }
  const [planForm, setPlanForm] = useState(emptyPlan)
  const [editingPlan, setEditingPlan] = useState<string | null>(null)
  async function savePlan() {
    const name = planForm.name.trim().slice(0, 60)
    if (!name) return
    const row = {
      name,
      price: Math.max(0, Number(String(planForm.price).replace(',', '.')) || 0),
      uses_per_month: planForm.uses === '' ? null : Math.max(1, Math.round(Number(planForm.uses))),
      service_ids: planForm.service_ids,
      description: planForm.description.trim().slice(0, 200) || null,
    }
    if (editingPlan) await supabase.from('subscription_plans').update(row).eq('id', editingPlan)
    else await supabase.from('subscription_plans').insert({ ...row, business_id: businessId })
    setPlanForm(emptyPlan); setEditingPlan(null)
    router.refresh()
  }
  async function togglePlan(p: PlanRow) {
    await supabase.from('subscription_plans').update({ is_active: !p.is_active }).eq('id', p.id)
    router.refresh()
  }

  // ── Assinantes ──
  const activePlans = plans.filter((p) => p.is_active)
  const [subForm, setSubForm] = useState({ clientId: '', planId: '', start: today() })
  const [subError, setSubError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ id: string; ok: boolean; text: string } | null>(null)
  const [payMethod, setPayMethod] = useState<Record<string, 'pix' | 'cash' | 'card'>>({})

  async function addSub() {
    if (!subForm.clientId || !subForm.planId) return
    setSubError('')
    const { error } = await supabase.from('client_subscriptions').insert({
      business_id: businessId, client_id: subForm.clientId, plan_id: subForm.planId,
      current_period_start: subForm.start, next_charge_date: plusMonth(subForm.start), status: 'active',
    })
    if (error) { setSubError(error.code === '23505' ? t('subs.alreadySubscribed') : t('subs.error')); return }
    setSubForm({ clientId: '', planId: '', start: today() })
    router.refresh()
  }

  // Payment received: records the sale (club fee) and starts a new one-month period from today.
  async function registerPayment(s: SubRow) {
    setBusy(s.id)
    const method = payMethod[s.id] ?? 'pix'
    const { error } = await supabase.from('transactions').insert({
      business_id: businessId, client_id: s.clientId, amount: s.price, payment_method: method, status: 'completed',
      items: [{ name: t('subs.feeItem', { plan: s.planName }), price: s.price, qty: 1, kind: CLUB_FEE }],
    })
    if (!error) {
      const start = today()
      await supabase.from('client_subscriptions').update({ status: 'active', current_period_start: start, next_charge_date: plusMonth(start) }).eq('id', s.id)
      setNotice({ id: s.id, ok: true, text: t('subs.paid') })
    } else setNotice({ id: s.id, ok: false, text: t('subs.error') })
    setBusy(null)
    router.refresh()
  }

  async function sendCharge(s: SubRow) {
    setBusy(s.id)
    const res = await fetch('/api/subscriptions/charge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: s.id }) })
    const json = await res.json().catch(() => ({}))
    const code = res.ok ? 'sent' : (json.error as string) ?? 'error'
    setNotice({ id: s.id, ok: res.ok, text: t(`charge.${['sent', 'no_pix_key', 'no_phone', 'not_connected'].includes(code) ? code : 'error'}`) })
    setBusy(null)
    if (res.ok) router.refresh()
  }

  async function cancelSub(s: SubRow) {
    if (!confirm(t('subs.cancelConfirm', { client: s.clientName }))) return
    await supabase.from('client_subscriptions').update({ status: 'cancelled' }).eq('id', s.id)
    router.refresh()
  }

  const mrr = subs.filter((s) => s.status === 'active').reduce((a, s) => a + s.price, 0)

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 max-w-5xl">
      {/* Resumo */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className={card}><div className="text-xs text-gray-500">{t('summary.subscribers')}</div><div className="text-2xl font-bold text-gray-900">{subs.length}</div></div>
        <div className={card}><div className="text-xs text-gray-500">{t('summary.monthly')}</div><div className="text-2xl font-bold text-gray-900">{money(mrr)}</div></div>
        <div className={`${card} col-span-2 md:col-span-1`}><div className="text-xs text-gray-500">{t('summary.overdue')}</div><div className="text-2xl font-bold text-gray-900">{subs.filter((s) => s.status === 'overdue' || s.nextCharge < today()).length}</div></div>
      </div>

      {!hasPix && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t('noPix')} <a href="/settings" className="font-semibold underline">{t('setupPix')}</a>
        </div>
      )}

      {/* Assinantes */}
      <section className={card}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-4"><Crown className="w-4 h-4 text-violet-500" />{t('subs.title')}</h2>
        {subs.length === 0 ? (
          <p className="text-sm text-gray-500 py-4 text-center">{t('subs.empty')}</p>
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase">
                  <th className="text-left px-5 py-2 font-medium">{t('subs.client')}</th>
                  <th className="text-left px-3 py-2 font-medium">{t('subs.plan')}</th>
                  <th className="text-left px-3 py-2 font-medium">{t('subs.usage')}</th>
                  <th className="text-left px-3 py-2 font-medium">{t('subs.nextCharge')}</th>
                  <th className="px-5 py-2" />
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => {
                  const late = s.status === 'overdue' || s.nextCharge < today()
                  return (
                    <tr key={s.id} className="border-b border-gray-100 last:border-0 align-top">
                      <td className="px-5 py-3 font-medium text-gray-900">{s.clientName}</td>
                      <td className="px-3 py-3 text-gray-600">{s.planName}<div className="text-xs text-gray-400">{money(s.price)}</div></td>
                      <td className="px-3 py-3 text-gray-600 tabular-nums">{s.limit === null ? t('subs.usedUnlimited', { used: s.used }) : `${s.used} / ${s.limit}`}</td>
                      <td className="px-3 py-3">
                        <span className={late ? 'text-red-600 font-medium' : 'text-gray-600'}>{br(s.nextCharge)}</span>
                        {late && <Badge variant="destructive" className="ml-2">{t('subs.late')}</Badge>}
                        {s.lastChargeSent && <div className="text-xs text-gray-400">{t('subs.chargeSentAt', { date: new Date(s.lastChargeSent).toLocaleDateString('pt-BR') })}</div>}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <select value={payMethod[s.id] ?? 'pix'} onChange={(e) => setPayMethod((m) => ({ ...m, [s.id]: e.target.value as 'pix' | 'cash' | 'card' }))}
                            className="border border-gray-200 rounded-lg px-2 py-1 text-xs">
                            <option value="pix">Pix</option>
                            <option value="cash">{t('subs.cash')}</option>
                            <option value="card">{t('subs.card')}</option>
                          </select>
                          <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => registerPayment(s)}>
                            <Check className="w-3.5 h-3.5 mr-1" />{t('subs.registerPayment')}
                          </Button>
                          <Button size="sm" variant="outline" disabled={busy === s.id || !s.hasPhone || !hasPix} onClick={() => sendCharge(s)} title={!s.hasPhone ? t('charge.no_phone') : undefined}>
                            {busy === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 mr-1" />}{t('subs.sendCharge')}
                          </Button>
                          <button onClick={() => cancelSub(s)} className="text-xs text-red-500 hover:underline px-1">{t('subs.cancel')}</button>
                        </div>
                        {notice?.id === s.id && <p className={`text-xs mt-1 text-right ${notice.ok ? 'text-green-600' : 'text-red-600'}`}>{notice.text}</p>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">{t('subs.addTitle')}</h3>
          {activePlans.length === 0 ? (
            <p className="text-sm text-gray-500">{t('subs.needPlan')}</p>
          ) : (
            <div className="grid sm:grid-cols-4 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-500">{t('subs.client')}</label>
                <select value={subForm.clientId} onChange={(e) => setSubForm((f) => ({ ...f, clientId: e.target.value }))} className={input}>
                  <option value="">{t('subs.pickClient')}</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.phone ? ` · ${c.phone}` : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500">{t('subs.plan')}</label>
                <select value={subForm.planId} onChange={(e) => setSubForm((f) => ({ ...f, planId: e.target.value }))} className={input}>
                  <option value="">{t('subs.pickPlan')}</option>
                  {activePlans.map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.price)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500">{t('subs.start')}</label>
                <input type="date" value={subForm.start} onChange={(e) => setSubForm((f) => ({ ...f, start: e.target.value }))} className={input} />
              </div>
              <div className="sm:col-span-4 flex items-center gap-3">
                <Button onClick={addSub} disabled={!subForm.clientId || !subForm.planId}><Plus className="w-4 h-4 mr-1" />{t('subs.addButton')}</Button>
                {subError && <span className="text-xs text-red-600">{subError}</span>}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Planos */}
      <section className={card}>
        <h2 className="text-sm font-semibold text-gray-900 mb-4">{t('plans.title')}</h2>
        {plans.length === 0 ? (
          <p className="text-sm text-gray-500 mb-4">{t('plans.empty')}</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3 mb-5">
            {plans.map((p) => (
              <div key={p.id} className={`rounded-lg border p-4 ${p.is_active ? 'border-gray-200' : 'border-dashed border-gray-200 opacity-60'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-sm text-gray-600">{money(p.price)} {t('plans.perMonth')}</div>
                  </div>
                  <button onClick={() => { setEditingPlan(p.id); setPlanForm({ name: p.name, price: String(p.price), uses: p.uses_per_month === null ? '' : String(p.uses_per_month), service_ids: p.service_ids, description: p.description ?? '' }) }} className="p-1.5 hover:bg-gray-100 rounded"><Pencil className="w-3.5 h-3.5 text-gray-500" /></button>
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  {p.uses_per_month === null ? t('plans.unlimited') : t('plans.uses', { n: p.uses_per_month })}
                  {' · '}
                  {p.service_ids.length === 0 ? t('plans.allServices') : services.filter((s) => p.service_ids.includes(s.id)).map((s) => s.name).join(', ')}
                </div>
                {p.description && <p className="mt-1 text-xs text-gray-400">{p.description}</p>}
                <button onClick={() => togglePlan(p)} className="mt-2 text-xs text-blue-600 hover:underline">{p.is_active ? t('plans.deactivate') : t('plans.activate')}</button>
              </div>
            ))}
          </div>
        )}
        <div className="pt-4 border-t border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">{editingPlan ? t('plans.editTitle') : t('plans.addTitle')}</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500">{t('plans.name')}</label>
              <input value={planForm.name} onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))} placeholder={t('plans.namePlaceholder')} className={input} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">{t('plans.price')}</label>
              <input inputMode="decimal" value={planForm.price} onChange={(e) => setPlanForm((f) => ({ ...f, price: e.target.value }))} placeholder="150,00" className={input} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">{t('plans.usesLabel')}</label>
              <input type="number" min={1} value={planForm.uses} onChange={(e) => setPlanForm((f) => ({ ...f, uses: e.target.value }))} placeholder={t('plans.usesPlaceholder')} className={input} />
            </div>
            <div className="sm:col-span-3">
              <label className="text-xs font-medium text-gray-500">{t('plans.services')}</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {services.map((s) => {
                  const on = planForm.service_ids.includes(s.id)
                  return (
                    <button key={s.id} type="button" onClick={() => setPlanForm((f) => ({ ...f, service_ids: on ? f.service_ids.filter((x) => x !== s.id) : [...f.service_ids, s.id] }))}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${on ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                      {s.name}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-gray-400 mt-1">{t('plans.servicesHint')}</p>
            </div>
            <div className="sm:col-span-3">
              <label className="text-xs font-medium text-gray-500">{t('plans.description')}</label>
              <input value={planForm.description} onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))} placeholder={t('plans.descriptionPlaceholder')} className={input} />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            {editingPlan && <Button variant="outline" onClick={() => { setEditingPlan(null); setPlanForm(emptyPlan) }}>{t('plans.cancel')}</Button>}
            <Button onClick={savePlan} disabled={!planForm.name.trim()}><Plus className="w-4 h-4 mr-1" />{editingPlan ? t('plans.save') : t('plans.add')}</Button>
          </div>
        </div>
      </section>

      {/* Fidelidade */}
      <section className={card}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-1"><Gift className="w-4 h-4 text-amber-500" />{t('loyalty.title')}</h2>
        <p className="text-xs text-gray-500 mb-4">{t('loyalty.hint')}</p>
        <label className="flex items-center gap-2 text-sm text-gray-800 mb-4">
          <input type="checkbox" checked={loyalty.enabled} onChange={(e) => setLoyalty((l) => ({ ...l, enabled: e.target.checked }))} className="h-4 w-4" />
          {t('loyalty.enabled')}
        </label>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500">{t('loyalty.visits')}</label>
            <input type="number" min={2} max={50} value={loyalty.visits} onChange={(e) => setLoyalty((l) => ({ ...l, visits: Number(e.target.value) }))} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-gray-500">{t('loyalty.reward')}</label>
            <input value={loyalty.reward} onChange={(e) => setLoyalty((l) => ({ ...l, reward: e.target.value }))} placeholder={t('loyalty.defaultReward')} className={input} />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2">{t('loyalty.example', { visits: loyalty.visits || 10, reward: loyalty.reward || t('loyalty.defaultReward') })}</p>
        <Button className="mt-4" onClick={saveLoyalty}>{loyaltySaved ? <><Check className="w-4 h-4 mr-1" />{t('loyalty.saved')}</> : t('loyalty.save')}</Button>
      </section>
    </div>
  )
}

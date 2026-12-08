import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Header } from '@/components/layout/header'
import { getAuthUser } from '@/lib/auth-user'
import { getBusinessForOwner } from '@/lib/business'
import { dayInZone } from '@/lib/reports'
import { ClubView, type PlanRow, type SubRow } from './club-view'

// Clube de assinatura e fidelidade (fork Duollab).
export default async function ClubPage() {
  const user = await getAuthUser()
  const business = await getBusinessForOwner(user!.id)
  if (!business) redirect('/onboarding')
  const supabase = await createClient()
  const t = await getTranslations('club')

  const [{ data: plans }, { data: subs }, { data: clients }, { data: services }] = await Promise.all([
    supabase.from('subscription_plans').select('id, name, price, uses_per_month, service_ids, description, is_active').eq('business_id', business.id).order('created_at'),
    supabase.from('client_subscriptions')
      .select('id, client_id, plan_id, status, current_period_start, next_charge_date, last_charge_sent_at, clients(name, phone, whatsapp_number), subscription_plans(name, price, uses_per_month)')
      .eq('business_id', business.id).neq('status', 'cancelled').order('next_charge_date'),
    supabase.from('clients').select('id, name, phone').eq('business_id', business.id).order('name').limit(1000),
    supabase.from('services').select('id, name').eq('business_id', business.id).eq('is_active', true).order('name'),
  ])

  // usage in the current period of each subscription
  const subList = subs ?? []
  const used: Record<string, number> = {}
  if (subList.length) {
    const minStart = subList.reduce((m, s) => (s.current_period_start < m ? s.current_period_start : m), subList[0].current_period_start)
    const { data: uses } = await supabase.from('transactions').select('subscription_id, items, created_at')
      .in('subscription_id', subList.map((s) => s.id)).gte('created_at', `${minStart}T00:00:00`)
    for (const u of uses ?? []) {
      const s = subList.find((x) => x.id === u.subscription_id)
      if (!s || u.created_at < `${s.current_period_start}T00:00:00`) continue
      const n = Array.isArray(u.items) ? (u.items as { qty?: number }[]).reduce((a, i) => a + (Number(i?.qty) || 1), 0) : 1
      used[s.id] = (used[s.id] ?? 0) + n
    }
  }

  const rows: SubRow[] = subList.map((s) => {
    const c = s.clients as unknown as { name: string; phone: string | null; whatsapp_number: string | null } | null
    const p = s.subscription_plans as unknown as { name: string; price: number; uses_per_month: number | null } | null
    return {
      id: s.id, clientId: s.client_id, planId: s.plan_id, status: s.status as SubRow['status'],
      periodStart: s.current_period_start, nextCharge: s.next_charge_date, lastChargeSent: s.last_charge_sent_at,
      clientName: c?.name ?? '—', hasPhone: !!(c?.whatsapp_number || c?.phone),
      planName: p?.name ?? '—', price: Number(p?.price ?? 0), limit: p?.uses_per_month ?? null, used: used[s.id] ?? 0,
    }
  })

  return (
    <>
      <Header title={t('title')} />
      <ClubView
        businessId={business.id}
        currency={business.currency || 'BRL'}
        today={dayInZone(new Date(), business.timezone || 'America/Sao_Paulo')}
        hasPix={!!business.pix_key}
        loyalty={{ enabled: business.loyalty_enabled, visits: business.loyalty_visits, reward: business.loyalty_reward }}
        plans={(plans ?? []).map((p) => ({ ...p, price: Number(p.price) })) as PlanRow[]}
        subs={rows}
        clients={clients ?? []}
        services={services ?? []}
      />
    </>
  )
}

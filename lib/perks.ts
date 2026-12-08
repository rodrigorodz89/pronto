/**
 * Clube de assinatura e fidelidade: saldo do cliente (fork Duollab).
 * Used by the POS (to offer the subscription / reward) and by the client card.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { CLUB_FEE } from '@/lib/reports'

export interface SubscriptionStatus {
  id: string
  planName: string
  status: 'active' | 'overdue'
  /** null = unlimited */
  limit: number | null
  used: number
  /** null = unlimited */
  remaining: number | null
  /** empty = every service */
  serviceIds: string[]
  periodStart: string
  nextChargeDate: string
}

export interface LoyaltyStatus {
  stamps: number
  goal: number
  reward: string
  ready: boolean
}

type Item = { qty?: number }
const itemCount = (items: unknown) =>
  Array.isArray(items) ? items.reduce((n: number, i: Item) => n + (Number(i?.qty) || 1), 0) : 1

type Db = SupabaseClient<any, any, any>

export async function getSubscriptionStatus(db: Db, clientId: string): Promise<SubscriptionStatus | null> {
  const { data: sub } = await db
    .from('client_subscriptions')
    .select('id, status, current_period_start, next_charge_date, subscription_plans(name, uses_per_month, service_ids)')
    .eq('client_id', clientId)
    .in('status', ['active', 'overdue'])
    .maybeSingle()
  if (!sub) return null
  const plan = sub.subscription_plans as unknown as { name: string; uses_per_month: number | null; service_ids: string[] } | null
  const { data: uses } = await db
    .from('transactions')
    .select('items')
    .eq('subscription_id', sub.id)
    .gte('created_at', `${sub.current_period_start}T00:00:00`)
  const used = (uses ?? []).reduce((n, t) => n + itemCount(t.items), 0)
  const limit = plan?.uses_per_month ?? null
  return {
    id: sub.id,
    planName: plan?.name ?? '',
    status: sub.status as 'active' | 'overdue',
    limit,
    used,
    remaining: limit === null ? null : Math.max(0, limit - used),
    serviceIds: plan?.service_ids ?? [],
    periodStart: sub.current_period_start,
    nextChargeDate: sub.next_charge_date,
  }
}

/** Paid visits since the last reward (subscription uses do not count). */
export async function getLoyaltyStatus(
  db: Db,
  clientId: string,
  cfg: { enabled: boolean; visits: number; reward: string },
): Promise<LoyaltyStatus | null> {
  if (!cfg.enabled) return null
  const { data: last } = await db
    .from('loyalty_redemptions')
    .select('created_at')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  let q = db
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', clientId)
    .eq('status', 'completed')
    .neq('payment_method', 'subscription')
    .gt('amount', 0)
    // the club's monthly fee is a payment, not a visit
    .not('items', 'cs', JSON.stringify([{ kind: CLUB_FEE }]))
  if (last?.created_at) q = q.gt('created_at', last.created_at)
  const { count } = await q
  const stamps = count ?? 0
  return { stamps: Math.min(stamps, cfg.visits), goal: cfg.visits, reward: cfg.reward, ready: stamps >= cfg.visits }
}

/** Whether every cart service is covered by the plan and there is balance left. */
export function subscriptionCovers(sub: SubscriptionStatus | null, cart: { serviceId: string; qty: number }[]): boolean {
  if (!sub || sub.status !== 'active' || cart.length === 0) return false
  const qty = cart.reduce((n, i) => n + i.qty, 0)
  if (sub.remaining !== null && sub.remaining < qty) return false
  return sub.serviceIds.length === 0 || cart.every((i) => sub.serviceIds.includes(i.serviceId))
}

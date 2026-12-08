/**
 * Clube de assinatura: sends the monthly fee to the client's WhatsApp with a
 * Pix "copia e cola" of the barbershop's own key (fork Duollab).
 * Shared by the "Cobrar" button (owner session) and the daily cron (service role).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { sendWhatsAppMessage, type WaBusiness } from '@/lib/whatsapp'
import { waLang, waSubscriptionCharge } from '@/lib/wa-messages'
import { pixPayload } from '@/lib/pix'
import { firstName } from '@/lib/email'
import { formatCurrency } from '@/lib/utils'

export interface ChargeBusiness extends WaBusiness {
  name: string
  notification_language?: string | null
  pix_key?: string | null
  pix_name?: string | null
  pix_city?: string | null
}

export type ChargeResult =
  | { ok: true }
  | { ok: false; error: 'not_found' | 'no_pix_key' | 'no_phone' | 'not_connected' | 'error' }

type Db = SupabaseClient<any, any, any>

export async function sendSubscriptionCharge(db: Db, biz: ChargeBusiness, subscriptionId: string): Promise<ChargeResult> {
  const { data: sub } = await db
    .from('client_subscriptions')
    .select('id, clients(name, phone, whatsapp_number), subscription_plans(name, price)')
    .eq('id', subscriptionId)
    .eq('business_id', biz.id)
    .maybeSingle()
  if (!sub) return { ok: false, error: 'not_found' }
  if (!biz.pix_key) return { ok: false, error: 'no_pix_key' }

  const client = sub.clients as unknown as { name: string; phone: string | null; whatsapp_number: string | null } | null
  const plan = sub.subscription_plans as unknown as { name: string; price: number } | null
  const to = client?.whatsapp_number || client?.phone
  if (!client || !plan || !to) return { ok: false, error: 'no_phone' }

  let pixCode: string
  try {
    pixCode = pixPayload({
      key: biz.pix_key, name: biz.pix_name || biz.name, city: biz.pix_city || 'BRASIL',
      amount: Number(plan.price), txid: `CLUBE${String(sub.id).replace(/-/g, '').slice(0, 12)}`,
    })
  } catch {
    return { ok: false, error: 'no_pix_key' }
  }
  const [text, code] = waSubscriptionCharge(waLang(biz.notification_language), {
    clientName: firstName(client.name), planName: plan.name, businessName: biz.name,
    amount: formatCurrency(Number(plan.price), biz.currency || 'BRL'), pixCode,
  })
  const r = await sendWhatsAppMessage(biz, to, text)
  if (!r.ok) return { ok: false, error: r.reason === 'not_connected' || r.reason === 'no_phone' ? r.reason : 'error' }
  await sendWhatsAppMessage(biz, to, code)
  await db.from('client_subscriptions').update({ last_charge_sent_at: new Date().toISOString() }).eq('id', sub.id)
  return { ok: true }
}

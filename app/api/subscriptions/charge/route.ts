import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getBusinessForOwner } from '@/lib/business'
import { sendSubscriptionCharge } from '@/lib/subscription-charge'
import { apiError } from '@/lib/api-error'

// Club charge (fork Duollab): sends the client the monthly fee with a Pix
// "copia e cola" from the barbershop's own WhatsApp. Owner only.
// The cron sends the same message on the due date.
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError('unauthorized', 401)
  const biz = await getBusinessForOwner(user.id)
  if (!biz) return apiError('businessNotFound', 404)

  const body = (await req.json().catch(() => null)) as { id?: string } | null
  if (!body?.id) return apiError('invalidJson', 400)

  const r = await sendSubscriptionCharge(supabase, biz, body.id)
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.error === 'not_found' ? 404 : r.error === 'error' || r.error === 'not_connected' ? 502 : 400 })
  return NextResponse.json({ ok: true })
}

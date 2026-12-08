'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { formatCurrency, formatDate, formatInBusinessTimezone } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Pencil, Trash2, CalendarDays, DollarSign, Clock, UserCheck, Crown, Gift } from 'lucide-react'
import type { LoyaltyStatus, SubscriptionStatus } from '@/lib/perks'
import { DatePicker } from '@/components/ui/date-picker'

interface Appointment {
  id: string
  starts_at: string
  ends_at: string
  status: string
  price: number | null
  services: { name: string } | null
  employees: { name: string } | null
}

interface Client {
  id: string
  name: string
  phone: string | null
  email: string | null
  birthday: string | null
  notes: string | null
  tags: string[]
  total_visits: number
  total_spent: number
  last_visit_at: string | null
  created_at: string
  telegram_id: string | null
  viber_user_id: string | null
  whatsapp_number: string | null
}

interface Props {
  client: Client
  appointments: Appointment[]
  currency: string
  timezone: string
  businessId: string
  subscription?: SubscriptionStatus | null
  loyalty?: LoyaltyStatus | null
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  completed: 'bg-amber-100 text-amber-700',
  paid: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600',
  no_show: 'bg-gray-100 text-gray-500',
}

function validatePhone(phone: string, invalidMsg: string): string | null {
  if (!phone) return null
  if (!/^[\d\s+\-()]+$/.test(phone)) return invalidMsg
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return invalidMsg
  return null
}

function validateBirthday(birthday: string, invalidMsg: string): string | null {
  if (!birthday) return null
  const d = new Date(birthday + 'T00:00:00')
  if (isNaN(d.getTime()) || d.getFullYear() < 1900 || d > new Date()) return invalidMsg
  return null
}

export function ClientDetailView({ client: initial, appointments, currency, timezone, businessId, subscription, loyalty }: Props) {
  const supabase = createClient()
  const router = useRouter()
  const t = useTranslations('clientDetail')
  const [client, setClient] = useState(initial)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    name: initial.name,
    phone: initial.phone ?? '',
    email: initial.email ?? '',
    birthday: initial.birthday ?? '',
    notes: initial.notes ?? '',
    tags: initial.tags.join(', '),
    whatsapp_number: initial.whatsapp_number ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editErrors, setEditErrors] = useState<{ phone?: string; birthday?: string }>({})

  async function save() {
    const phoneErr = validatePhone(form.phone, t('phoneInvalid'))
    const bdErr = validateBirthday(form.birthday, t('dateInvalid'))
    if (phoneErr || bdErr) {
      setEditErrors({ phone: phoneErr ?? undefined, birthday: bdErr ?? undefined })
      return
    }
    setEditErrors({})
    setSaving(true)
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
    const { data } = await supabase.from('clients').update({
      name: form.name,
      phone: form.phone || null,
      email: form.email || null,
      birthday: form.birthday || null,
      notes: form.notes || null,
      tags,
      whatsapp_number: form.whatsapp_number || null,
    }).eq('id', client.id).select().single()

    if (data) setClient({ ...client, ...data })
    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  async function deleteClient() {
    await supabase.from('clients').delete().eq('id', client.id)
    // Hard navigate so /crm list is fetched fresh (bypasses Next.js router cache)
    window.location.href = '/crm'
  }

  const stats = [
    { label: t('stats.totalVisits'), value: String(client.total_visits), icon: CalendarDays, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: t('stats.totalSpent'), value: formatCurrency(client.total_spent, currency), icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50' },
    { label: t('stats.lastVisit'), value: client.last_visit_at ? formatInBusinessTimezone(client.last_visit_at, timezone) : t('stats.never'), icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: t('stats.clientSince'), value: formatInBusinessTimezone(client.created_at, timezone), icon: UserCheck, color: 'text-orange-600', bg: 'bg-orange-50' },
  ]

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <div className="text-lg font-bold text-gray-900">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Clube e fidelidade (fork Duollab) */}
      {(subscription || loyalty) && (
        <div className="grid sm:grid-cols-2 gap-4">
          {subscription && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900"><Crown className="w-4 h-4 text-violet-500" />{t('perks.club')}</div>
                <div className="mt-1 text-sm text-gray-700">{subscription.planName}</div>
                <div className={`text-xs ${subscription.status === 'overdue' ? 'text-red-600' : 'text-gray-500'}`}>
                  {subscription.status === 'overdue'
                    ? t('perks.overdue')
                    : subscription.limit === null
                      ? t('perks.unlimited', { used: subscription.used })
                      : t('perks.usage', { used: subscription.used, limit: subscription.limit })}
                  {' · '}{t('perks.nextCharge', { date: new Date(subscription.nextChargeDate + 'T12:00:00').toLocaleDateString('pt-BR') })}
                </div>
              </CardContent>
            </Card>
          )}
          {loyalty && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900"><Gift className="w-4 h-4 text-amber-500" />{t('perks.loyalty', { stamps: loyalty.stamps, goal: loyalty.goal })}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Array.from({ length: loyalty.goal }, (_, i) => (
                    <span key={i} className={`h-5 w-5 rounded-full border ${i < loyalty.stamps ? 'border-amber-500 bg-amber-500' : 'border-gray-300'}`} />
                  ))}
                </div>
                <div className="mt-2 text-xs text-gray-500">{loyalty.ready ? t('perks.ready', { reward: loyalty.reward }) : t('perks.reward', { reward: loyalty.reward })}</div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Client info card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              {client.name}
              <div className="flex items-center gap-2">
                {!editing && (
                  <button onClick={() => setEditing(true)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                    <Pencil className="w-4 h-4 text-gray-500" />
                  </button>
                )}
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500">{t('deleteConfirm')}</span>
                    <button onClick={deleteClient} className="text-xs px-2 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700">
                      {t('deleteButton')}
                    </button>
                    <button onClick={() => setConfirmDelete(false)} className="text-xs px-2 py-1 border border-gray-200 rounded-lg hover:bg-gray-50">
                      {t('cancelButton')}
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDelete(true)} className="p-1.5 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {editing ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.name')}</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.phone')}</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    onBlur={() => {
                      const e = validatePhone(form.phone, t('phoneInvalid'))
                      setEditErrors((prev) => ({ ...prev, phone: e ?? undefined }))
                    }}
                    className={`w-full mt-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${editErrors.phone ? 'border-red-400' : 'border-gray-200'}`}
                  />
                  {editErrors.phone && <p className="text-xs text-red-500 mt-1">{editErrors.phone}</p>}
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.email')}</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.birthday')}</label>
                  <div
                    className="mt-1"
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        const err = validateBirthday(form.birthday, t('dateInvalid'))
                        setEditErrors((prev) => ({ ...prev, birthday: err ?? undefined }))
                      }
                    }}
                  >
                    <DatePicker
                      value={form.birthday}
                      onChange={(v) => {
                        setForm((f) => ({ ...f, birthday: v }))
                        setEditErrors((prev) => ({ ...prev, birthday: undefined }))
                      }}
                    />
                  </div>
                  {editErrors.birthday && <p className="text-xs text-red-500 mt-1">{editErrors.birthday}</p>}
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.whatsappNumber')}</label>
                  <input
                    type="tel"
                    value={form.whatsapp_number}
                    onChange={(e) => setForm((f) => ({ ...f, whatsapp_number: e.target.value }))}
                    placeholder={t('fields.phonePlaceholder')}
                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.tags')}</label>
                  <input type="text" value={form.tags}
                    onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                    placeholder={t('fields.tagsPlaceholder')}
                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">{t('fields.notes')}</label>
                  <textarea value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    rows={3} placeholder={t('fields.notesPlaceholder')}
                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" size="sm" onClick={() => setEditing(false)}>{t('cancelButton')}</Button>
                  <Button size="sm" onClick={save} disabled={saving || !form.name}>
                    {saving ? '…' : t('saveButton')}
                  </Button>
                </div>

              </div>
            ) : (
              <div className="space-y-3 text-sm">
                {client.phone && (
                  <div className="flex gap-2">
                    <span className="text-gray-400 w-16 shrink-0">{t('fields.phone')}</span>
                    <a href={`tel:${client.phone}`} className="text-blue-600 hover:underline">{client.phone}</a>
                  </div>
                )}
                {client.email && (
                  <div className="flex gap-2">
                    <span className="text-gray-400 w-16 shrink-0">{t('fields.email')}</span>
                    <a href={`mailto:${client.email}`} className="text-blue-600 hover:underline">{client.email}</a>
                  </div>
                )}
                {client.birthday && (
                  <div className="flex gap-2">
                    <span className="text-gray-400 w-16 shrink-0">{t('fields.birthday')}</span>
                    <span className="text-gray-700">{formatDate(client.birthday)}</span>
                  </div>
                )}
                {client.tags.length > 0 && (
                  <div className="flex gap-2 flex-wrap pt-1">
                    {client.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">{tag}</Badge>
                    ))}
                  </div>
                )}
                {client.whatsapp_number && (
                  <div className="flex gap-2">
                    <span className="text-gray-400 w-16 shrink-0">{t('fields.whatsappNumber')}</span>
                    <a href={`https://wa.me/${client.whatsapp_number.replace(/^\+/, '').replace(/\s/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:underline">
                      {client.whatsapp_number}
                    </a>
                  </div>
                )}

                {client.notes && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg text-gray-600 text-xs leading-relaxed">
                    {client.notes}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Visit history */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t('appointments.heading')}</CardTitle>
          </CardHeader>
          <CardContent>
            {appointments.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">{t('appointments.empty')}</p>
            ) : (
              <div className="space-y-3">
                {appointments.map((a) => (
                  <div key={a.id} className="flex items-start justify-between py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {a.services?.name ?? '—'}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {formatInBusinessTimezone(a.starts_at, timezone)} · {formatInBusinessTimezone(a.starts_at, timezone, 'time')}
                        {a.employees?.name && ` · ${a.employees.name}`}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 ml-3 shrink-0">
                      {a.price != null && (
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(a.price, currency)}
                        </span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[a.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {t(`status.${a.status}` as any)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

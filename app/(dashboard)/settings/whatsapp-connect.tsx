'use client'

/**
 * Connects the barbershop's own WhatsApp number (fork Duollab) through
 * /api/whatsapp: QR code or 8-character code typed on the phone, then status,
 * test message and disconnect. Replaces the Meta Cloud API form of the original.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, CheckCircle2, AlertCircle, QrCode, KeyRound, Send, LogOut, Smartphone } from 'lucide-react'

type WaState = 'connected' | 'connecting' | 'disconnected'
type Status = { configured: boolean; state: WaState; phone?: string | null }

const PAIRING_LIMIT_MS = 3 * 60_000

function prettyPhone(digits: string | null | undefined): string {
  if (!digits) return ''
  const m = digits.match(/^55(\d{2})(\d{4,5})(\d{4})$/)
  return m ? `+55 (${m[1]}) ${m[2]}-${m[3]}` : `+${digits}`
}

export function WhatsAppConnect() {
  const t = useTranslations('settings.notifications.waha')
  const [status, setStatus] = useState<Status | null>(null)
  const [mode, setMode] = useState<'qr' | 'code' | null>(null)
  const [phone, setPhone] = useState('')
  const [qr, setQr] = useState<string | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [busy, setBusy] = useState<'connect' | 'disconnect' | 'test' | null>(null)
  const [expired, setExpired] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const startedAt = useRef(0)

  const errorText = useCallback((code: string | undefined) => {
    if (code === 'not_connected') return t('errors.notConnected')
    if (code === 'no_whatsapp') return t('errors.noWhatsapp')
    if (code === 'bad_request') return t('errors.badPhone')
    if (code === 'not_configured') return t('unavailable')
    if (code === 'not_allowed') return t('errors.notAllowed')
    return t('errors.generic')
  }, [t])

  const load = useCallback(async (withQr = false) => {
    try {
      const res = await fetch(`/api/whatsapp${withQr ? '?qr=1' : ''}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) return null
      setStatus({ configured: json.configured, state: json.state, phone: json.phone })
      if (json.qr) setQr(json.qr)
      return json as Status & { qr?: string | null }
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    let alive = true
    fetch('/api/whatsapp', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => { if (alive && json) setStatus({ configured: json.configured, state: json.state, phone: json.phone }) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  // While pairing: status every 3 s, a fresh QR every 15 s, give up after 3 min.
  const pairing = status?.state === 'connecting' && mode !== null && !expired
  useEffect(() => {
    if (!pairing) return
    let tick = 0
    const id = setInterval(async () => {
      tick++
      if (Date.now() - startedAt.current > PAIRING_LIMIT_MS) { setExpired(true); return }
      const s = await load(mode === 'qr' && tick % 5 === 0)
      if (s?.state === 'connected') { setMode(null); setQr(null); setCode(null) }
    }, 3000)
    return () => clearInterval(id)
  }, [pairing, mode, load])

  async function post(body: Record<string, unknown>) {
    const res = await fetch('/api/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json().catch(() => ({}))
    return { ok: res.ok, json }
  }

  async function connect(how: 'qr' | 'code') {
    setBusy('connect'); setMsg(null); setExpired(false); setQr(null); setCode(null)
    const { ok, json } = await post(how === 'code' ? { action: 'connect', phone } : { action: 'connect' })
    setBusy(null)
    if (!ok) { setMsg({ ok: false, text: errorText(json.error) }); return }
    startedAt.current = Date.now()
    setMode(how)
    setStatus((s) => ({ configured: true, ...s, state: json.state, phone: json.phone ?? null }))
    if (json.state === 'connected') { setMode(null); return }
    if (json.qr) setQr(json.qr)
    if (json.code) setCode(json.code)
    if (!json.qr && !json.code) setMsg({ ok: false, text: t('errors.generic') })
  }

  async function disconnect(confirmFirst: boolean) {
    if (confirmFirst && !window.confirm(t('disconnectConfirm'))) return
    setBusy('disconnect'); setMsg(null)
    const { ok, json } = await post({ action: 'disconnect' })
    setBusy(null)
    setMode(null); setQr(null); setCode(null); setExpired(false)
    if (!ok) { setMsg({ ok: false, text: errorText(json.error) }); return }
    setStatus((s) => ({ configured: true, ...s, state: 'disconnected', phone: null }))
  }

  async function sendTest() {
    setBusy('test'); setMsg(null)
    const { ok, json } = await post({ action: 'test' })
    setBusy(null)
    setMsg(ok ? { ok: true, text: t('testSent', { phone: prettyPhone(json.to) }) } : { ok: false, text: errorText(json.error) })
  }

  const state = status?.state ?? 'disconnected'
  const phoneDigits = phone.replace(/\D/g, '')

  return (
    <div>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm font-medium text-gray-900">{t('label')}</span>
        {status === null ? <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />
          : state === 'connected' ? <Badge variant="success"><CheckCircle2 className="w-3 h-3 mr-1" />{t('connected')}</Badge>
          : state === 'connecting' && mode ? <Badge variant="secondary">{t('connecting')}</Badge>
          : <Badge variant="secondary">{t('notConnected')}</Badge>}
      </div>
      <p className="text-xs text-gray-500 mb-3">{t('description')}</p>

      {status && !status.configured && (
        <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">{t('unavailable')}</p>
      )}

      {/* Connected */}
      {status?.configured && state === 'connected' && (
        <div className="space-y-3">
          {status.phone && (
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <Smartphone className="w-4 h-4 text-gray-400" />
              {t('number', { phone: prettyPhone(status.phone) })}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={sendTest} disabled={busy !== null}>
              {busy === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Send className="w-4 h-4 mr-1.5" />{t('test')}</>}
            </Button>
            <Button variant="outline" onClick={() => disconnect(true)} disabled={busy !== null} className="text-red-600 hover:text-red-700">
              {busy === 'disconnect' ? <Loader2 className="w-4 h-4 animate-spin" /> : <><LogOut className="w-4 h-4 mr-1.5" />{t('disconnect')}</>}
            </Button>
          </div>
        </div>
      )}

      {/* Pairing in progress */}
      {status?.configured && state !== 'connected' && mode && (
        <div className="border border-gray-200 rounded-xl p-4 space-y-3">
          {expired ? (
            <p className="text-sm text-gray-600">{t('expired')}</p>
          ) : mode === 'qr' ? (
            <>
              <p className="text-xs text-gray-600">{t('qrSteps')}</p>
              <div className="flex justify-center">
                {qr
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={qr} alt={t('qrAlt')} width={232} height={232} className="w-[232px] h-[232px] rounded-lg border border-gray-100 bg-white p-2" />
                  : <div className="w-[232px] h-[232px] flex flex-col items-center justify-center gap-2 text-xs text-gray-400 border border-dashed border-gray-200 rounded-lg">
                      <Loader2 className="w-5 h-5 animate-spin" />{t('qrLoading')}
                    </div>}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-gray-600">{t('codeSteps')}</p>
              <div className="text-center font-mono text-3xl font-semibold tracking-[0.2em] text-gray-900 py-2">
                {code ?? <Loader2 className="w-6 h-6 animate-spin inline" />}
              </div>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {expired && (
              <Button onClick={() => connect(mode)} disabled={busy !== null}>
                {busy === 'connect' ? <Loader2 className="w-4 h-4 animate-spin" /> : t('retry')}
              </Button>
            )}
            <Button variant="outline" onClick={() => disconnect(false)} disabled={busy !== null}>
              {busy === 'disconnect' ? <Loader2 className="w-4 h-4 animate-spin" /> : t('cancel')}
            </Button>
          </div>
        </div>
      )}

      {/* Not connected: choose how */}
      {status?.configured && state !== 'connected' && !mode && (
        <div className="space-y-3">
          <Button onClick={() => connect('qr')} disabled={busy !== null}>
            {busy === 'connect' && !phoneDigits ? <Loader2 className="w-4 h-4 animate-spin" /> : <><QrCode className="w-4 h-4 mr-1.5" />{t('qrButton')}</>}
          </Button>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="h-px flex-1 bg-gray-100" />{t('or')}<span className="h-px flex-1 bg-gray-100" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">{t('phoneLabel')}</label>
            <div className="mt-1 flex flex-col sm:flex-row gap-2">
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t('phonePlaceholder')}
                className="flex-1 min-w-0 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button variant="outline" onClick={() => connect('code')} disabled={busy !== null || phoneDigits.length < 10}>
                {busy === 'connect' && phoneDigits ? <Loader2 className="w-4 h-4 animate-spin" /> : <><KeyRound className="w-4 h-4 mr-1.5" />{t('codeButton')}</>}
              </Button>
            </div>
          </div>
        </div>
      )}

      {msg && (
        <div className={`mt-3 flex items-start gap-2 text-xs rounded-lg px-3 py-2 border ${msg.ok ? 'text-green-700 bg-green-50 border-green-200' : 'text-red-700 bg-red-50 border-red-200'}`}>
          {msg.ok ? <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />}{msg.text}
        </div>
      )}
    </div>
  )
}

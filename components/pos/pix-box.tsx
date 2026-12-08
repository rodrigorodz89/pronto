'use client'

import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Check, Copy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { pixPayload } from '@/lib/pix'

export interface PixConfig { key: string; name: string; city: string }

// QR Code + "copia e cola" for a static Pix with the exact amount (fork Duollab).
export function PixBox({ pix, amount, reference, compact = false }: { pix: PixConfig; amount: number; reference?: string; compact?: boolean }) {
  const t = useTranslations('pix')
  const payload = useMemo(() => {
    try { return pixPayload({ ...pix, amount, txid: reference }) } catch { return null }
  }, [pix, amount, reference])
  const [img, setImg] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    if (payload) QRCode.toDataURL(payload, { margin: 1, width: 360, errorCorrectionLevel: 'M' }).then((u) => { if (alive) setImg(u) }).catch(() => {})
    return () => { alive = false }
  }, [payload])

  if (!payload) return <p className="text-xs text-red-600">{t('invalidKey')}</p>

  return (
    <div className={`rounded-xl border border-gray-200 bg-gray-50 p-3 text-center ${compact ? '' : 'space-y-2'}`}>
      {img
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={img} alt={t('qrAlt')} className={`mx-auto rounded-lg bg-white p-1 ${compact ? 'h-32 w-32' : 'h-44 w-44'}`} />
        : <div className={`mx-auto animate-pulse rounded-lg bg-gray-200 ${compact ? 'h-32 w-32' : 'h-44 w-44'}`} />}
      <p className="text-[11px] text-gray-500">{t('receiver', { name: pix.name })}</p>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(payload).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}
        className="mx-auto inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? t('copied') : t('copy')}
      </button>
    </div>
  )
}

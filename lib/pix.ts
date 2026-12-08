/**
 * Pix "copia e cola" / QR Code payload (BR Code, padrão EMV do Banco Central) — fork Duollab.
 *
 * Static Pix: the barbershop's own key, the exact amount and a short reference.
 * The money goes straight to the barbershop's account; there is no payment
 * provider in between, so confirmation is manual (the owner checks the bank app).
 */

function field(id: string, value: string): string {
  const len = value.length
  if (len > 99) throw new Error(`pix field ${id} too long`)
  return id + String(len).padStart(2, '0') + value
}

/** CRC16-CCITT (poly 0x1021, init 0xFFFF), as required by the BR Code. */
export function crc16(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** ASCII only (no accents), trimmed to `max` characters. */
export function pixText(v: string, max: number): string {
  return v
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .,\-/@&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim()
}

function validCpf(d: string): boolean {
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false
  const dv = (n: number) => {
    let s = 0
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i)
    const r = (s * 10) % 11
    return r === 10 ? 0 : r
  }
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10])
}

export type PixKeyType = 'email' | 'evp' | 'cpf' | 'cnpj' | 'phone'

/**
 * Normalizes a key typed in any common format: e-mail, random key (EVP), CPF,
 * CNPJ or phone ("(11) 99999-8888" becomes "+5511999998888"). Returns null when
 * the text is not a valid key.
 */
export function normalizePixKey(raw: string): { key: string; type: PixKeyType } | null {
  const v = raw.trim()
  if (!v) return null
  if (v.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { key: v.toLowerCase(), type: 'email' } : null
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) return { key: v.toLowerCase(), type: 'evp' }
  const digits = v.replace(/\D/g, '')
  if (v.startsWith('+')) return digits.length >= 12 && digits.length <= 13 ? { key: '+' + digits, type: 'phone' } : null
  if (digits.length === 14) return { key: digits, type: 'cnpj' }
  if (digits.length === 11 && validCpf(digits) && !/[()]/.test(v)) return { key: digits, type: 'cpf' }
  if (digits.length === 10 || digits.length === 11) return { key: '+55' + digits, type: 'phone' }
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) return { key: '+' + digits, type: 'phone' }
  return null
}

export interface PixInput {
  key: string
  name: string
  city: string
  amount?: number
  /** Reference shown in the bank statement (letters and digits, up to 25). */
  txid?: string
  description?: string
}

/** Builds the "copia e cola" text. Throws if the key is invalid. */
export function pixPayload(input: PixInput): string {
  const k = normalizePixKey(input.key)
  if (!k) throw new Error('invalid pix key')
  const name = pixText(input.name, 25) || 'RECEBEDOR'
  const city = pixText(input.city, 15) || 'BRASIL'
  const txid = (input.txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'
  const desc = input.description ? pixText(input.description, 40) : ''

  const account = field('00', 'br.gov.bcb.pix') + field('01', k.key) + (desc ? field('02', desc) : '')
  let p =
    field('00', '01') +
    field('26', account) +
    field('52', '0000') +
    field('53', '986') +
    (input.amount && input.amount > 0 ? field('54', input.amount.toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', name) +
    field('60', city) +
    field('62', field('05', txid))
  p += '6304'
  return p + crc16(p)
}

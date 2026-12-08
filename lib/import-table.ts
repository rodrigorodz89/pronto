/**
 * Shared spreadsheet reading for the client and product importers (fork Duollab).
 *
 * The original importers only understood English headers ("name", "phone") and
 * the client one only comma-separated CSV. A Brazilian barbershop's file
 * usually comes from Excel: headers like "Nome" / "Telefone", ";" as separator
 * and Windows-1252 text. Everything here is pure except readTable().
 */
import * as XLSX from 'xlsx'

// ─── Text and CSV ────────────────────────────────────────────────────────────

/** Lowercase, no accents, "_-." as spaces, single spaces: "Preço_de-Venda " → "preco de venda". */
export function normalizeHeader(h: unknown): string {
  return String(h ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[_\-.:/()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** UTF-8 when valid, otherwise Windows-1252 (what Excel "CSV" uses on Brazilian Windows). BOM removed. */
export function decodeText(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder('windows-1252').decode(bytes)
  }
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/** The most frequent of , ; and tab in the header line (outside quotes). */
export function detectDelimiter(firstLine: string): string {
  const count: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
  let inQuotes = false
  for (const ch of firstLine) {
    if (ch === '"') inQuotes = !inQuotes
    else if (!inQuotes && ch in count) count[ch]++
  }
  const [best, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0]
  return n > 0 ? best : ','
}

/** RFC 4180 CSV → rows of trimmed cells; blank rows dropped. */
export function parseCSV(text: string, delimiter = ','): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0

  const endRow = () => {
    row.push(field.trim())
    if (row.some((c) => c !== '')) rows.push(row)
    row = []
    field = ''
  }

  while (i < text.length) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') { field += '"'; i += 2; continue }
      if (ch === '"') { inQuotes = false; i++; continue }
      field += ch; i++; continue
    }

    if (ch === '"') { inQuotes = true; i++; continue }
    if (ch === delimiter) { row.push(field.trim()); field = ''; i++; continue }
    if (ch === '\r' && next === '\n') { endRow(); i += 2; continue }
    if (ch === '\n' || ch === '\r') { endRow(); i++; continue }

    field += ch; i++
  }

  if (field.length > 0 || row.length > 0) endRow()
  return rows
}

/** Reads a .csv / .xlsx / .xls file into rows of strings (first row = headers). */
export async function readTable(file: File): Promise<string[][]> {
  const ext = file.name.split('.').pop()?.toLowerCase()
  const buffer = await file.arrayBuffer()

  if (ext === 'xlsx' || ext === 'xls') {
    const wb = XLSX.read(buffer, { type: 'array' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' })
    return rows
      .map((r) => r.map((c) => String(c ?? '').trim()))
      .filter((r) => r.some((c) => c !== ''))
  }

  const text = decodeText(buffer)
  return parseCSV(text, detectDelimiter(text.split(/\r?\n/)[0] ?? ''))
}

// ─── Column detection ────────────────────────────────────────────────────────

export interface ColumnSpec {
  /** Header names in any supported language; compared after normalizeHeader(). Strongest first. */
  keywords: string[]
  /** Headers containing any of these are never picked for this field by partial match. */
  exclude?: string[]
}

function matchesPartially(header: string, kw: string): boolean {
  // Very short keywords ("tel", "un", "obs") must be a whole word, or "un" would match "unidades".
  return kw.length <= 3 ? header.split(' ').includes(kw) : header.includes(kw)
}

/**
 * Finds the column of each field: first exact header matches for every field,
 * then partial matches for the ones still missing. A column is used once, and
 * fields earlier in `specs` win partial-match ties.
 */
export function detectColumns<K extends string>(headers: string[], specs: Record<K, ColumnSpec>): Record<K, number> {
  const norm = headers.map(normalizeHeader)
  const result = {} as Record<K, number>
  const used = new Set<number>()
  const fields = Object.keys(specs) as K[]

  for (const f of fields) {
    result[f] = -1
    for (const kw of specs[f].keywords.map(normalizeHeader)) {
      const i = norm.findIndex((h, idx) => !used.has(idx) && h === kw)
      if (i !== -1) { result[f] = i; used.add(i); break }
    }
  }

  for (const f of fields) {
    if (result[f] !== -1) continue
    const exclude = (specs[f].exclude ?? []).map(normalizeHeader)
    for (const kw of specs[f].keywords.map(normalizeHeader)) {
      const i = norm.findIndex((h, idx) =>
        !used.has(idx) && matchesPartially(h, kw) && !exclude.some((x) => h.includes(x)))
      if (i !== -1) { result[f] = i; used.add(i); break }
    }
  }

  return result
}

// ─── Clients ─────────────────────────────────────────────────────────────────

const LAST_NAME = ['sobrenome', 'ultimo nome', 'last name', 'surname', 'family name', 'apellidos', 'apellido', 'cognome']

export const CLIENT_COLUMNS = {
  name: {
    keywords: [
      'nome completo', 'nome do cliente', 'nome', 'cliente', 'nominativo',
      'full name', 'client name', 'customer name', 'contact name', 'name', 'first name',
      'nombre completo', 'nombre', 'nome e cognome', 'primeiro nome',
    ],
    exclude: LAST_NAME,
  },
  lastName: { keywords: LAST_NAME },
  phone: {
    keywords: [
      'telefone', 'celular', 'whatsapp', 'fone', 'telemovel', 'telefono', 'movil', 'cellulare',
      'phone', 'mobile', 'cell', 'telephone', 'tel', 'zap', 'whats', 'number',
    ],
  },
  email: { keywords: ['e mail', 'email', 'correo electronico', 'correo', 'mail'] },
  notes: {
    keywords: [
      'observacoes', 'observacao', 'obs', 'anotacoes', 'notas', 'nota', 'comentarios', 'comentario',
      'notes', 'note', 'comments', 'comment', 'memo', 'note cliente',
    ],
  },
} satisfies Record<string, ColumnSpec>

export type ClientColumns = Record<keyof typeof CLIENT_COLUMNS, number>

export interface ClientRow { name: string; phone: string; email: string; notes: string }

/** Full-name headers ("Nome completo") are never joined with a last-name column. */
function isFullNameHeader(h: string): boolean {
  const n = normalizeHeader(h)
  return ['complet', 'full', 'nominativo', 'cognome e nome', 'nome e cognome'].some((x) => n.includes(x))
}

export function rowsToClients(headers: string[], rows: string[][], cols: ClientColumns): ClientRow[] {
  const joinLast = cols.lastName >= 0 && cols.name >= 0 && !isFullNameHeader(headers[cols.name] ?? '')
  const cell = (row: string[], i: number) => (i >= 0 ? String(row[i] ?? '').trim() : '')
  return rows.map((row) => ({
    name: joinLast ? [cell(row, cols.name), cell(row, cols.lastName)].filter(Boolean).join(' ') : cell(row, cols.name),
    phone: cell(row, cols.phone),
    email: cell(row, cols.email),
    notes: cell(row, cols.notes),
  }))
}

// ─── Products ────────────────────────────────────────────────────────────────

const BARCODE = ['codigo de barras', 'cod barras', 'cod de barras', 'barcode', 'ean', 'gtin', 'upc', 'codice a barre', 'codigo de barra']
const COST = ['custo', 'cost', 'costo', 'compra', 'acquisto']

// Order matters for partial matches: barcode before sku, cost before sell price.
export const PRODUCT_COLUMNS = {
  name: {
    keywords: [
      'nome do produto', 'produto', 'nome', 'name', 'product', 'item',
      'producto', 'nombre', 'prodotto', 'articolo', 'articulo',
    ],
    exclude: ['codigo', 'categoria', 'category'],
  },
  barcode: { keywords: BARCODE },
  sku: { keywords: ['sku', 'codigo', 'cod', 'referencia', 'ref', 'code', 'codice'], exclude: ['barra', 'barcode', 'ean', 'gtin', 'upc'] },
  category: { keywords: ['categoria', 'grupo', 'category', 'group', 'familia'] },
  unit: {
    keywords: ['unidade de medida', 'unidade', 'unid', 'und', 'un', 'unit', 'uom', 'unidad', 'unita'],
    exclude: ['estoque', 'quantidade', 'qtd', 'saldo', 'stock', 'quantity', 'cantidad'],
  },
  quantity: {
    keywords: ['quantidade', 'qtd', 'qtde', 'estoque', 'saldo', 'quantity', 'qty', 'stock', 'cantidad', 'quantita', 'giacenza'],
  },
  cost_price: {
    keywords: ['preco de custo', 'preco custo', 'valor de custo', 'custo', 'cost price', 'cost', 'precio de costo', 'costo', 'prezzo di acquisto'],
  },
  sell_price: {
    keywords: [
      'preco de venda', 'preco venda', 'valor de venda', 'preco', 'valor',
      'sell price', 'selling price', 'retail price', 'sale price', 'price',
      'precio de venta', 'precio', 'prezzo di vendita', 'prezzo',
    ],
    exclude: COST,
  },
  description: { keywords: ['descricao', 'observacoes', 'obs', 'description', 'notes', 'descripcion', 'descrizione'] },
} satisfies Record<string, ColumnSpec>

export type ProductColumns = Record<keyof typeof PRODUCT_COLUMNS, number>

// ─── Numbers ─────────────────────────────────────────────────────────────────

/**
 * "R$ 1.234,50" → 1234.5, "12,5" → 12.5, "1,234.50" → 1234.5, "10 un" → 10.
 * When both separators appear the last one is the decimal; a single comma is
 * decimal (Brazilian files); repeated separators are thousands.
 */
export function parseLocaleNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null
  if (typeof val === 'number') return Number.isFinite(val) ? val : null
  let s = String(val).trim().replace(/[^\d.,-]/g, '')
  if (!/\d/.test(s)) return null
  const commas = (s.match(/,/g) ?? []).length
  const dots = (s.match(/\./g) ?? []).length
  if (commas && dots) {
    const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.'
    s = s.split(decimal === ',' ? '.' : ',').join('').replace(decimal, '.')
  } else if (commas) {
    s = commas > 1 ? s.split(',').join('') : s.replace(',', '.')
  } else if (dots > 1) {
    s = s.split('.').join('')
  }
  const n = parseFloat(s)
  return Number.isNaN(n) ? null : n
}

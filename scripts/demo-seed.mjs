// Demo barbershop with fictitious data (fork Duollab).
//
//   node --env-file=.env scripts/demo-seed.mjs
//
// Creates (or rebuilds) ONE business, slug `barbearia-demo`, and fills it with
// services, barbers, clients, ~75 days of appointments and sales, club plans,
// subscribers, loyalty and stock. Dates are relative to "today" in the shop's
// timezone, so run it again whenever the demo looks stale. Every statement is
// scoped to that business id: nothing else in the database is touched.
//
// Needs: DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Optional: DEMO_EMAIL, DEMO_PASSWORD, DEMO_CRED_FILE (where a generated
// password is written when the owner account is created), DEMO_COVER_FILE.
//
// Client phones use area code 20, which does not exist in Brazil, so a
// connected WhatsApp can never message a real person from this data.
import crypto from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { Client } = require('pg')

const SLUG = 'barbearia-demo'
const TZ = 'America/Sao_Paulo'
const OFFSET = '-03:00' // Brazil has had no DST since 2019
const HISTORY_DAYS = 75
const FUTURE_DAYS = 7
const EMAIL = process.env.DEMO_EMAIL || 'demo@duollab.com'
const SUPA = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '')
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!process.env.DATABASE_URL || !SUPA || !SERVICE_KEY) {
  console.error('Missing DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

// ── helpers ──────────────────────────────────────────────────────────────────
let seed = 20261208
const rnd = () => { // mulberry32: same data on every run
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1))
const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
const weighted = (arr, w) => {
  let r = rnd() * arr.reduce((s, x) => s + w(x), 0)
  for (const x of arr) { r -= w(x); if (r <= 0) return x }
  return arr[arr.length - 1]
}
const uuid = () => crypto.randomUUID()
const pad = (n) => String(n).padStart(2, '0')
const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
const dayAt = (offset) => { const d = new Date(`${todayStr}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d }
const ymd = (d) => d.toISOString().slice(0, 10)
const addMonth = (s) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1); return ymd(d) }
const ts = (day, minutes) => `${day}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00${OFFSET}`

async function insert(db, table, rows) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100)
    const values = []
    const sql = chunk.map((r, ri) => `(${cols.map((c, ci) => { values.push(r[c]); return `$${ri * cols.length + ci + 1}` }).join(',')})`).join(',')
    await db.query(`insert into public.${table} (${cols.join(',')}) values ${sql}`, values)
  }
}

// ── fictitious catalogue ─────────────────────────────────────────────────────
const SERVICES = [
  { name: 'Corte masculino', price: 45, duration_min: 30, w: 40, description: 'Corte na tesoura ou na máquina, com acabamento.' },
  { name: 'Corte + Barba', price: 70, duration_min: 60, w: 25, description: 'Corte completo e barba com toalha quente.' },
  { name: 'Barba completa', price: 35, duration_min: 30, w: 15, description: 'Barba desenhada na navalha, com toalha quente.' },
  { name: 'Corte infantil', price: 35, duration_min: 30, w: 6, description: 'Para crianças de até 12 anos.' },
  { name: 'Pigmentação de barba', price: 40, duration_min: 30, w: 4, description: 'Preenche as falhas e realça o desenho.' },
  { name: 'Sobrancelha', price: 15, duration_min: 15, w: 6, description: 'Limpeza e alinhamento na navalha.' },
]
const BARBERS = [
  { name: 'Rafael', commission_pct: 40 },
  { name: 'Bruno', commission_pct: 50 },
  { name: 'Diego', commission_pct: 35 },
]
const PRODUCTS = [
  ['Pomada modeladora', 'POM-01', 'Finalização', 14, 5, 18.9, 39.9],
  ['Cera matte', 'CER-02', 'Finalização', 9, 5, 21.0, 44.9],
  ['Gel fixador', 'GEL-03', 'Finalização', 3, 5, 9.5, 22.9],
  ['Óleo para barba', 'OLE-04', 'Barba', 11, 4, 22.5, 49.9],
  ['Balm pós-barba', 'BAL-05', 'Barba', 7, 4, 19.0, 42.9],
  ['Shampoo anticaspa', 'SHA-06', 'Cabelo', 6, 4, 16.0, 34.9],
  ['Tônico capilar', 'TON-07', 'Cabelo', 2, 3, 28.0, 59.9],
  ['Lâminas (caixa com 10)', 'LAM-08', 'Uso interno', 20, 8, 6.5, 0],
]
const FIRST = ['Lucas', 'Mateus', 'Gabriel', 'Pedro', 'João', 'Rafael', 'Thiago', 'Felipe', 'Gustavo', 'Bruno', 'Leonardo', 'Daniel', 'Vinícius', 'André', 'Marcelo', 'Eduardo', 'Caio', 'Henrique', 'Rodrigo', 'Fábio', 'Igor', 'Renato', 'Diego', 'Murilo', 'Samuel', 'Otávio', 'Alexandre', 'Ricardo', 'Fernando', 'Júlio', 'Wesley', 'Anderson', 'Carlos', 'Paulo', 'Sérgio', 'Vítor', 'Enzo', 'Davi', 'Miguel', 'Arthur']
const LAST = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Lima', 'Araújo', 'Fernandes', 'Carvalho', 'Gomes', 'Martins', 'Rocha', 'Ribeiro', 'Alves', 'Monteiro', 'Mendes', 'Barros', 'Freitas', 'Barbosa', 'Pinto', 'Moreira', 'Cavalcanti', 'Dias', 'Castro', 'Campos', 'Cardoso']
const CLIENT_COUNT = 160

// ── owner account ────────────────────────────────────────────────────────────
async function ensureOwner(db) {
  const found = await db.query('select id from auth.users where email = $1', [EMAIL])
  if (found.rows[0]) return found.rows[0].id
  const password = process.env.DEMO_PASSWORD || crypto.randomBytes(9).toString('base64url')
  const r = await fetch(`${SUPA}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password, email_confirm: true }),
  })
  const j = await r.json()
  if (!r.ok || !j.id) throw new Error(`could not create the owner account: ${r.status} ${j.msg || j.error_description || ''}`)
  if (!process.env.DEMO_PASSWORD) {
    const file = process.env.DEMO_CRED_FILE || 'CONTA-DEMO.local.txt'
    fs.writeFileSync(file, `# Conta da barbearia de demonstração (${SLUG}). Fora do git.\nEMAIL=${EMAIL}\nSENHA=${password}\n`)
    console.log(`owner account created; password written to ${file}`)
  }
  return j.id
}

async function uploadCover(businessId) {
  const file = process.env.DEMO_COVER_FILE
  if (!file || !fs.existsSync(file)) return null
  const path = `${businessId}/cover-demo.jpg`
  const r = await fetch(`${SUPA}/storage/v1/object/logos/${path}`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
    body: fs.readFileSync(file),
  })
  if (!r.ok) { console.warn(`cover not uploaded: ${r.status}`); return null }
  return `${SUPA}/storage/v1/object/public/logos/${path}`
}

// ── main ─────────────────────────────────────────────────────────────────────
const db = new Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.MIGRATE_SSL === 'false' ? false : { rejectUnauthorized: false } })
await db.connect()
try {
  const ownerId = await ensureOwner(db)

  const shop = {
    owner_id: ownerId, name: 'Barbearia Modelo', slug: SLUG, type: 'barbershop',
    phone: '(20) 90000-0000', address: 'Rua das Tesouras, 123 - Centro, São Paulo - SP',
    timezone: TZ, currency: 'BRL', plan: 'free', onboarding_completed: true, brand_color: '#D0142C',
    enabled_modules: ['bookings', 'pos', 'crm', 'inventory', 'notifications'], notification_language: 'pt',
    pix_key: 'pix@barbearia-demo.example', pix_name: 'Barbearia Modelo', pix_city: 'Sao Paulo',
    loyalty_enabled: true, loyalty_visits: 10, loyalty_reward: 'Um corte grátis',
  }
  let { rows: [biz] } = await db.query('select id, owner_id from public.businesses where slug = $1', [SLUG])
  if (biz && biz.owner_id !== ownerId) throw new Error(`slug ${SLUG} belongs to another account; refusing to touch it`)

  await db.query('begin')
  if (!biz) {
    const cols = Object.keys(shop)
    const r = await db.query(`insert into public.businesses (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')}) returning id`, Object.values(shop))
    biz = { id: r.rows[0].id }
  } else {
    const cols = Object.keys(shop).filter((c) => c !== 'owner_id' && c !== 'slug')
    await db.query(`update public.businesses set ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')} where id = $1`, [biz.id, ...cols.map((c) => shop[c])])
    for (const t of ['loyalty_redemptions', 'transactions', 'appointments', 'client_subscriptions', 'subscription_plans', 'notification_log', 'inventory_movements', 'inventory_items', 'clients', 'employees', 'services', 'business_hours']) {
      await db.query(`delete from public.${t} where business_id = $1`, [biz.id])
    }
  }
  const B = biz.id

  // opening hours: Mon–Fri 9–19, Sat 9–17, Sun closed (0 = Sunday)
  const hours = (dow) => (dow === 0 ? null : dow === 6 ? [9 * 60, 17 * 60] : [9 * 60, 19 * 60])
  await insert(db, 'business_hours', [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    business_id: B, day_of_week: d, is_open: d !== 0, open_time: '09:00', close_time: d === 6 ? '17:00' : '19:00',
  })))

  const services = SERVICES.map((s) => ({ id: uuid(), ...s }))
  await insert(db, 'services', services.map(({ w, ...s }) => ({ ...s, business_id: B, is_active: true })))
  const svc = (name) => services.find((s) => s.name === name)

  const barbers = BARBERS.map((b) => ({ id: uuid(), ...b }))
  await insert(db, 'employees', barbers.map((b) => ({ ...b, business_id: B, role: 'employee', is_active: true })))

  await insert(db, 'inventory_items', PRODUCTS.map(([name, sku, category, quantity, low, cost, sell]) => ({
    business_id: B, name, sku, category, unit: 'pcs', quantity, low_stock_threshold: low, cost_price: cost, sell_price: sell,
  })))

  // clients: 5 club members, 15 regulars, the rest occasional
  const names = new Set()
  while (names.size < CLIENT_COUNT) names.add(`${pick(FIRST)} ${pick(LAST)}`)
  const clients = [...names].map((name, i) => {
    const birthday = i < 3 ? `${int(1980, 2002)}-${ymd(dayAt(i * 2)).slice(5)}` // birthdays this week
      : `${int(1972, 2006)}-${pad(int(1, 12))}-${pad(int(1, 28))}`
    return {
      id: uuid(), business_id: B, name, phone: `(20) 9${int(1000, 9999)}-${int(1000, 9999)}`, birthday,
      tags: i >= 5 && i < 20 ? ['Frequente'] : [], weight: i < 5 ? 3 : i < 20 ? 2.5 : 1,
      created_at: ts(ymd(dayAt(-HISTORY_DAYS - int(0, 200))), 10 * 60),
    }
  })
  await insert(db, 'clients', clients.map(({ weight, ...c }) => c))

  // club plans and subscribers
  const plans = [
    { id: uuid(), name: 'Clube Corte', price: 120, uses_per_month: 4, service_ids: [svc('Corte masculino').id], description: 'Até 4 cortes por mês.' },
    { id: uuid(), name: 'Clube Corte + Barba', price: 190, uses_per_month: 4, service_ids: [svc('Corte + Barba').id], description: 'Até 4 combos de corte e barba por mês.' },
    { id: uuid(), name: 'Clube Livre', price: 260, uses_per_month: null, service_ids: [], description: 'Todos os serviços, sem limite.' },
  ]
  await insert(db, 'subscription_plans', plans.map((p) => ({ ...p, business_id: B, is_active: true })))
  const start = (n) => ymd(dayAt(n))
  const subs = [
    { client: clients[0], plan: plans[0], status: 'active', current_period_start: start(-12), uses: 2 },
    { client: clients[1], plan: plans[1], status: 'active', current_period_start: start(-20), uses: 3 },
    { client: clients[2], plan: plans[0], status: 'active', current_period_start: start(-30), next_charge_date: todayStr, uses: 4 }, // due today
    { client: clients[3], plan: plans[2], status: 'overdue', current_period_start: start(-36), next_charge_date: start(-5), last_charge_sent_at: ts(start(-5), 9 * 60 + 5), uses: 5 },
    { client: clients[4], plan: plans[0], status: 'active', current_period_start: start(-3), uses: 0 },
  ].map((s) => ({ id: uuid(), next_charge_date: addMonth(s.current_period_start), last_charge_sent_at: null, ...s }))
  await insert(db, 'client_subscriptions', subs.map((s) => ({
    id: s.id, business_id: B, client_id: s.client.id, plan_id: s.plan.id, status: s.status,
    current_period_start: s.current_period_start, next_charge_date: s.next_charge_date, last_charge_sent_at: s.last_charge_sent_at,
    created_at: ts(s.current_period_start, 10 * 60),
  })))
  const subOf = (clientId) => subs.find((s) => s.client.id === clientId)

  // appointments and sales
  const appts = []
  const txs = []
  const redemptions = []
  const paidVisits = new Map() // loyalty stamps per client
  const item = (s) => ({ service_id: s.id, name: s.name, price: s.price, qty: 1 })

  for (let off = -HISTORY_DAYS; off <= FUTURE_DAYS; off++) {
    const d = dayAt(off)
    const day = ymd(d)
    const dow = d.getUTCDay()
    const h = hours(dow)
    if (!h) continue
    const busy = dow >= 5
    const seen = new Set()
    for (const barber of barbers) {
      let t = h[0] + 30 * int(0, 2)
      for (;;) {
        const client = weighted(clients.filter((c) => !seen.has(c.id) && c.created_at.slice(0, 10) <= day), (c) => c.weight)
        const sub = subOf(client.id)
        const covered = sub && day >= sub.current_period_start
        const service = covered && sub.plan.service_ids.length ? services.find((s) => s.id === sub.plan.service_ids[0]) : weighted(services, (s) => s.w)
        if (t + service.duration_min > h[1]) break
        seen.add(client.id)
        const id = uuid()
        const starts = ts(day, t)
        const ends = ts(day, t + service.duration_min)
        const roll = rnd()
        const past = off < 0
        const status = past ? (roll < 0.88 ? 'paid' : roll < 0.94 ? 'no_show' : 'cancelled') : (off === 0 || roll < 0.75 ? 'confirmed' : 'pending')
        appts.push({
          id, business_id: B, client_id: client.id, employee_id: barber.id, service_id: service.id,
          starts_at: starts, ends_at: ends, status, price: service.price, source: rnd() < 0.6 ? 'online' : 'manual',
          created_at: ts(ymd(dayAt(off - int(1, 5))), int(8 * 60, 21 * 60)),
        })
        if (status === 'paid') {
          const items = [item(service)]
          if (service.name !== 'Sobrancelha' && rnd() < 0.1) items.push(item(svc('Sobrancelha')))
          const subtotal = items.reduce((s, i) => s + i.price, 0)
          const tx = {
            id: uuid(), business_id: B, appointment_id: id, client_id: client.id, employee_id: barber.id,
            amount: subtotal, payment_method: weighted(['pix', 'card', 'cash'], (m) => ({ pix: 45, card: 30, cash: 25 })[m]),
            status: 'completed', items: JSON.stringify(items), commission_base: null, subscription_id: null,
            created_at: ts(day, t + service.duration_min + 3),
          }
          if (covered && sub.uses > 0 && items.length === 1) {
            // a visit paid with the club: nothing charged, the barber still earns on the list price
            Object.assign(tx, { amount: 0, payment_method: 'subscription', commission_base: subtotal, subscription_id: sub.id })
            sub.uses -= 1
          } else {
            const n = (paidVisits.get(client.id) ?? 0) + 1
            if (n > 10 && redemptions.length < 3 && items.length === 1) {
              // 11th visit: the loyalty reward
              Object.assign(tx, { amount: 0, payment_method: 'cash', commission_base: subtotal })
              redemptions.push({ business_id: B, client_id: client.id, transaction_id: tx.id, reward: shop.loyalty_reward, created_at: tx.created_at })
              paidVisits.set(client.id, 0)
            } else paidVisits.set(client.id, n)
          }
          txs.push(tx)
        }
        t += service.duration_min + 30 * int(0, busy ? 4 : 8)
      }
    }
    // walk-ins: sold at the counter, no appointment and no client on file
    if (off < 0) {
      for (let i = int(1, busy ? 4 : 2); i > 0; i--) {
        const service = weighted(services, (s) => s.w)
        txs.push({
          id: uuid(), business_id: B, appointment_id: null, client_id: null, employee_id: pick(barbers).id,
          amount: service.price, payment_method: weighted(['pix', 'card', 'cash'], (m) => ({ pix: 40, card: 25, cash: 35 })[m]),
          status: 'completed', items: JSON.stringify([item(service)]), commission_base: null, subscription_id: null,
          created_at: ts(day, int(h[0] + 20, h[1] - 10)),
        })
      }
    }
  }
  // the club's monthly fee, paid at the start of each period
  for (const s of subs) {
    txs.push({
      id: uuid(), business_id: B, appointment_id: null, client_id: s.client.id, employee_id: null,
      amount: s.plan.price, payment_method: 'pix', status: 'completed',
      items: JSON.stringify([{ kind: 'club_fee', name: `Mensalidade do clube: ${s.plan.name}`, price: s.plan.price, qty: 1 }]),
      commission_base: null, subscription_id: null, created_at: ts(s.current_period_start, 10 * 60 + 5),
    })
  }
  txs.sort((a, b) => (a.created_at < b.created_at ? -1 : 1)) // receipts numbered in order

  await insert(db, 'appointments', appts)
  await insert(db, 'transactions', txs)
  await insert(db, 'loyalty_redemptions', redemptions)

  const cover = await uploadCover(B)
  if (cover) await db.query('update public.businesses set cover_url = $2 where id = $1', [B, cover])
  await db.query('commit')

  console.log(JSON.stringify({
    business_id: B, slug: SLUG, today: todayStr, services: services.length, barbers: barbers.length, clients: clients.length,
    appointments: appts.length, upcoming: appts.filter((a) => a.status === 'confirmed' || a.status === 'pending').length,
    sales: txs.length, subscribers: subs.length, rewards: redemptions.length, cover: !!cover,
  }))
} catch (e) {
  await db.query('rollback').catch(() => {})
  console.error('demo seed failed:', e.message)
  process.exitCode = 1
} finally {
  await db.end()
}

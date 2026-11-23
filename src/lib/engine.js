// ─────────────────────────────────────────────────────────────
// WarungKu AI — Mesin Penalaran (DETERMINISTIK, berbasis aturan)
// Semua saran berasal dari aturan yang bisa dijelaskan, bukan dari
// model bahasa. Aturan-aturan ini yang membuat demo selalu jalan.
// ─────────────────────────────────────────────────────────────
import { CATALOG } from './parser.js'

// ── Bentuk state ─────────────────────────────────────────────
// state = {
//   warungName: string,
//   items: { [id]: { id, name, unit, stock, buyPrice, sellPrice, reorderAt, lastSoldAt: ISO|null, createdAt } },
//   ledger: [ { id, date: ISO, type: 'sale'|'purchase'|'stock', itemId, itemName, qty, unit, amount, cogs, note } ],
// }

let uidCounter = 0
export function uid() {
  return `e${Date.now().toString(36)}${(uidCounter++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
}

export function dayKey(date = new Date()) {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function isSameDay(a, b) {
  return dayKey(a) === dayKey(b)
}

/** Harga jual/modal yang dipakai: harga eksplisit dari kalimat, kalau tidak ada → harga katalog. */
function priceFor(entry, item) {
  const cat = item ?? CATALOG[entry.itemId]
  return {
    sell: cat?.sellPrice ?? 0,
    buy: cat?.buyPrice ?? 0,
  }
}

/**
 * Terapkan satu hasil parse ke state (immutable — kembalikan state baru).
 * Mengembalikan { state, applied: [ringkasan per entri] }.
 */
export function applyEntry(state, entry, when = new Date()) {
  const items = { ...state.items }
  let item = items[entry.itemId]
  const applied = { ...entry, type: entry.kind, date: when.toISOString(), id: uid() }

  // Barang belum dikenal → daftarkan. Kalau ada di katalog, pakai harga
  // katalog; kalau benar-benar baru, harga 0 (agen menandai "harga belum tahu").
  if (!item) {
    const cat = CATALOG[entry.itemId]
    item = {
      id: entry.itemId ?? `custom-${entry.itemName.toLowerCase().replace(/\s+/g, '-')}`,
      name: cat?.name ?? entry.itemName,
      unit: cat?.unit ?? entry.unit,
      stock: 0,
      buyPrice: cat?.buyPrice ?? 0,
      sellPrice: cat?.sellPrice ?? 0,
      reorderAt: cat?.reorderAt ?? 5,
      lastSoldAt: null,
      createdAt: when.toISOString(),
      custom: !cat,
    }
    items[item.id] = item
    applied.itemId = item.id
  }
  item = { ...item }
  items[item.id] = item

  const { sell, buy } = priceFor(entry, item)
  const qty = entry.qty

  if (entry.kind === 'sale') {
    const revenue = entry.money ?? qty * sell
    const cogs = qty * buy
    item.stock = Math.max(0, item.stock - qty)
    item.lastSoldAt = when.toISOString()
    applied.amount = revenue
    applied.cogs = cogs
    applied.note = entry.money != null
      ? `Terjual ${qty} ${item.unit} × ${entry.itemName}`
      : `Terjual ${qty} ${item.unit} × ${entry.itemName} @ ${sell ? `Rp${sell.toLocaleString('id-ID')}` : 'harga belum diset'}`
    if (item.stock < qty && item.stock === 0) applied.note += ' — stok sampai 0, cek restock!'
  } else if (entry.kind === 'purchase') {
    const cost = entry.money ?? qty * buy
    item.stock = item.stock + qty
    applied.amount = -cost // pengeluaran = negatif
    applied.cogs = 0
    applied.note = `Beli ${qty} ${item.unit} ${entry.itemName}`
  } else if (entry.kind === 'stock') {
    const before = item.stock
    item.stock = qty
    applied.amount = 0
    applied.cogs = 0
    applied.note = `Stok ${entry.itemName} dicatat ${qty} ${item.unit}${before !== qty ? ` (sebelumnya ${before})` : ''}`
  }

  const ledger = [...state.ledger, applied]
  return { state: { ...state, items, ledger }, applied }
}

// ── Dashboard ────────────────────────────────────────────────
export function dayTotals(state, date = new Date()) {
  const entries = state.ledger.filter((e) => isSameDay(new Date(e.date), date))
  let revenue = 0, cogs = 0, spend = 0, sales = 0, purchases = 0
  for (const e of entries) {
    if (e.type === 'sale') { revenue += e.amount || 0; cogs += e.cogs || 0; sales++ }
    if (e.type === 'purchase') { spend += Math.abs(e.amount || 0); purchases++ }
  }
  return { revenue, cogs, profit: revenue - cogs, spend, sales, purchases, entries }
}

export function topSellers(state, days = 7, limit = 5) {
  const since = Date.now() - days * 24 * 3600 * 1000
  const agg = {}
  for (const e of state.ledger) {
    if (e.type !== 'sale') continue
    if (new Date(e.date).getTime() < since) continue
    agg[e.itemId] = agg[e.itemId] || { itemId: e.itemId, name: e.itemName, qty: 0, revenue: 0 }
    agg[e.itemId].qty += e.qty
    agg[e.itemId].revenue += e.amount || 0
  }
  return Object.values(agg).sort((a, b) => b.revenue - a.revenue).slice(0, limit)
}

// ── Aturan restock ───────────────────────────────────────────
export function restockAlerts(state) {
  const alerts = []
  for (const item of Object.values(state.items)) {
    if (item.stock <= 0) {
      alerts.push({ level: 'danger', itemId: item.id, text: `${item.name} HABIS. Segera beli lagi sebelum pelanggan kecewa.` })
    } else if (item.stock <= item.reorderAt) {
      alerts.push({ level: 'warn', itemId: item.id, text: `${item.name} tinggal ${item.stock} ${item.unit} (batas aman ${item.reorderAt}). Waktunya restock.` })
    }
  }
  return alerts.sort((a, b) => (a.level === 'danger' ? 0 : 1) - (b.level === 'danger' ? 0 : 1))
}

// ── Aturan stok lambat ───────────────────────────────────────
export function slowStock(state, days = 7) {
  const since = Date.now() - days * 24 * 3600 * 1000
  const soldRecently = new Set(
    state.ledger.filter((e) => e.type === 'sale' && new Date(e.date).getTime() >= since).map((e) => e.itemId),
  )
  return Object.values(state.items).filter(
    (item) => item.stock > 0 && !soldRecently.has(item.id) && item.buyPrice > 0,
  )
}

// ── Ringkasan mingguan ───────────────────────────────────────
export function weeklySummary(state, days = 7) {
  const out = []
  const today = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const t = dayTotals(state, d)
    out.push({
      date: d,
      label: d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }),
      revenue: t.revenue,
      profit: t.profit,
      spend: t.spend,
      sales: t.sales,
    })
  }
  const totalRevenue = out.reduce((s, d) => s + d.revenue, 0)
  const totalProfit = out.reduce((s, d) => s + d.profit, 0)
  const totalSpend = out.reduce((s, d) => s + d.spend, 0)
  const bestDay = out.reduce((best, d) => (d.revenue > (best?.revenue ?? -1) ? d : best), null)
  return { days: out, totalRevenue, totalProfit, totalSpend, bestDay, avgDailyProfit: Math.round(totalProfit / days) }
}

// ── Saran proaktif (aturan yang bisa dijelaskan) ─────────────
export function suggestions(state) {
  const list = []
  const today = dayTotals(state)
  const week = weeklySummary(state)
  const alerts = restockAlerts(state)
  const slow = slowStock(state)

  // 1. Restock (paling penting)
  for (const a of alerts.filter((x) => x.level === 'danger')) list.push({ level: 'danger', text: a.text, rule: 'Aturan restock: stok 0' })
  for (const a of alerts.filter((x) => x.level === 'warn')) list.push({ level: 'warn', text: a.text, rule: 'Aturan restock: stok ≤ batas aman' })

  // 2. Laba hari ini
  if (today.sales > 0) {
    const margin = today.revenue > 0 ? Math.round((today.profit / today.revenue) * 100) : 0
    list.push({
      level: today.profit > 0 ? 'ok' : 'warn',
      text: `Hari ini laba ${today.profit >= 0 ? '' : 'minus '}Rp${Math.abs(today.profit).toLocaleString('id-ID')} dari penjualan Rp${today.revenue.toLocaleString('id-ID')} (margin ${margin}%).`,
      rule: 'Aturan laba: penjualan − modal',
    })
  } else {
    list.push({ level: 'info', text: 'Belum ada penjualan hari ini. Catat penjualanmu di chat agen, contoh: "Jual 5 mie instan".', rule: 'Aturan laba: belum ada data hari ini' })
  }

  // 3. Stok lambat
  for (const item of slow.slice(0, 3)) {
    list.push({
      level: 'info',
      text: `${item.name} sudah 7 hari tidak laku tapi masih ada ${item.stock} ${item.unit} (modal Rp${(item.stock * item.buyPrice).toLocaleString('id-ID')} mengendap). Coba turunkan harga atau pajang di depan.`,
      rule: 'Aturan stok lambat: tidak terjual 7 hari',
    })
  }

  // 4. Tren mingguan
  if (week.totalProfit > 0 && week.days.some((d) => d.sales > 0)) {
    list.push({
      level: 'ok',
      text: `Minggu ini rata-rata laba Rp${week.avgDailyProfit.toLocaleString('id-ID')}/hari. Hari terbaik: ${week.bestDay.label} (Rp${week.bestDay.revenue.toLocaleString('id-ID')}).`,
      rule: 'Aturan tren: rata-rata laba 7 hari',
    })
  }

  // 5. Top seller
  const top = topSellers(state, 7, 1)[0]
  if (top) {
    list.push({ level: 'info', text: `Barang paling laku minggu ini: ${top.name} (${top.qty} terjual, Rp${top.revenue.toLocaleString('id-ID')}). Pastikan stoknya aman.`, rule: 'Aturan tren: barang terlaris 7 hari' })
  }

  return list
}

/** Balasan agen (deterministik) untuk pesan yang berhasil diurai. */
export function agentReply(appliedList, unknowns, state) {
  const lines = []
  for (const a of appliedList) {
    if (a.type === 'sale') {
      lines.push(`✅ ${a.note} — masuk Rp${(a.amount || 0).toLocaleString('id-ID')}, laba Rp${((a.amount || 0) - (a.cogs || 0)).toLocaleString('id-ID')}.`)
    } else if (a.type === 'purchase') {
      lines.push(`✅ ${a.note} — keluar Rp${Math.abs(a.amount || 0).toLocaleString('id-ID')}.`)
    } else {
      lines.push(`✅ ${a.note}.`)
    }
  }
  for (const u of unknowns) {
    lines.push(`⚠️ Maaf, aku belum paham: "${u.raw}" (${u.reason}). Coba contoh: "Jual 5 mie instan" atau "Beli gula 2kg 34 ribu".`)
  }
  const alerts = restockAlerts(state).slice(0, 2)
  for (const a of alerts) lines.push(`🔔 ${a.text}`)
  return lines.join('\n')
}

/** Contoh kalimat untuk chip saran di chat. */
export const EXAMPLE_PROMPTS = [
  'Jual 20 mie instan, sisa 5 bungkus',
  'Beli gula 2kg 34 ribu',
  'Jual kopi 5 gelas 15 ribu',
  'Jual 3 indomie goreng 12 ribu',
  'Beli beras 10 kg 125 ribu',
  'Sisa telur 2 kg',
  'Jual air mineral 12 botol 36 ribu',
  'Mie habis',
]

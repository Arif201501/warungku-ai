// ─────────────────────────────────────────────────────────────
// WarungKu AI — Parser Bahasa Indonesia (DETERMINISTIK, offline)
// Mengurai catatan warung sehari-hari jadi catatan terstruktur.
// Tidak memakai API/AI eksternal apa pun. 100% aturan + kamus.
// ─────────────────────────────────────────────────────────────

// ── Kata bilangan ─────────────────────────────────────────────
const ONES = {
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7,
  delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11,
}
const TENS = { dua: 20, tiga: 30, empat: 40, lima: 50, enam: 60, tujuh: 70, delapan: 80, sembilan: 90 }

/** Ubah token kata bilangan ("dua puluh tiga") jadi angka. Kembalikan { value, used } atau null. */
function parseWordNumber(tokens, i) {
  const t = tokens[i]
  if (t === 'setengah') return { value: 0.5, used: 1 }
  if (t === 'se' || t === 'satu') return { value: 1, used: 1 }
  if (t === 'belas' || t === 'puluh') return null
  if (ONES[t] !== undefined) {
    // "dua belas" → 12, "dua puluh" → 20, "dua puluh tiga" → 23
    const next = tokens[i + 1]
    if (next === 'belas') return { value: ONES[t] + 10, used: 2 }
    if (next === 'puluh') {
      const third = tokens[i + 2]
      if (third && ONES[third] !== undefined) return { value: TENS[t] + ONES[third], used: 3 }
      return { value: TENS[t], used: 2 }
    }
    return { value: ONES[t], used: 1 }
  }
  return null
}

// ── Satuan ───────────────────────────────────────────────────
const UNITS = {
  kg: { base: 'kg', factor: 1 }, kilo: { base: 'kg', factor: 1 }, kilogram: { base: 'kg', factor: 1 },
  gram: { base: 'kg', factor: 0.001 }, gr: { base: 'kg', factor: 0.001 }, g: { base: 'kg', factor: 0.001 },
  liter: { base: 'liter', factor: 1 }, ltr: { base: 'liter', factor: 1 }, l: { base: 'liter', factor: 1 },
  ml: { base: 'liter', factor: 0.001 }, mililiter: { base: 'liter', factor: 0.001 },
  bungkus: { base: 'bungkus', factor: 1 }, bks: { base: 'bungkus', factor: 1 },
  pcs: { base: 'pcs', factor: 1 }, biji: { base: 'pcs', factor: 1 },
  botol: { base: 'botol', factor: 1 }, btl: { base: 'botol', factor: 1 },
  dus: { base: 'dus', factor: 1 }, karton: { base: 'dus', factor: 1 },
  renteng: { base: 'renteng', factor: 1 }, renceng: { base: 'renteng', factor: 1 },
  sachet: { base: 'sachet', factor: 1 }, saset: { base: 'sachet', factor: 1 },
  gelas: { base: 'gelas', factor: 1 }, kaleng: { base: 'kaleng', factor: 1 },
  pack: { base: 'pack', factor: 1 }, lusin: { base: 'pcs', factor: 12 }, ikat: { base: 'ikat', factor: 1 },
}

// ── Kata kerja ───────────────────────────────────────────────
const VERBS = {
  sale: ['jual', 'jualin', 'laku', 'terjual', 'dijual', 'jualkan'],
  purchase: ['beli', 'belanja', 'kulak', 'dibeli', 'belikan', 'borong'],
  stock: ['sisa', 'tinggal', 'stok', 'stock', 'ada'],
  empty: ['habis', 'kosong', 'abis'],
}

// ── Kata pengisi yang dibuang dari nama barang ───────────────
const FILLER = new Set([
  'yang', 'ada', 'dan', 'tolong', 'catat', 'catet', 'kemarin', 'kemaren', 'hari', 'ini',
  'tadi', 'pagi', 'siang', 'sore', 'malam', 'di', 'ke', 'dari', 'buat', 'untuk', 'sama',
  'sudah', 'udah', 'lagi', 'aja', 'saja', 'dong', 'ya', 'nih', 'sih', 'nya', 'buah',
  'rupiah', 'rp', 'per', 'total', 'semua', 'tadi', 'barusan', 'kemarin',
])

// ── Katalog barang warung (harga modal & jual per satuan dasar) ──
// Harga realistis warung Indonesia, 2026 (Rp).
export const CATALOG = {
  'mie instan': { name: 'Mie Instan', unit: 'bungkus', buyPrice: 2800, sellPrice: 3500, reorderAt: 10 },
  'gula pasir': { name: 'Gula Pasir', unit: 'kg', buyPrice: 16500, sellPrice: 18000, reorderAt: 2 },
  'kopi sachet': { name: 'Kopi Sachet', unit: 'sachet', buyPrice: 1000, sellPrice: 1500, reorderAt: 10 },
  teh: { name: 'Teh', unit: 'pcs', buyPrice: 800, sellPrice: 1000, reorderAt: 10 },
  beras: { name: 'Beras', unit: 'kg', buyPrice: 12000, sellPrice: 13500, reorderAt: 5 },
  'minyak goreng': { name: 'Minyak Goreng', unit: 'liter', buyPrice: 33000, sellPrice: 36000, reorderAt: 2 },
  telur: { name: 'Telur', unit: 'kg', buyPrice: 26000, sellPrice: 29000, reorderAt: 2 },
  'air mineral': { name: 'Air Mineral', unit: 'botol', buyPrice: 2500, sellPrice: 3500, reorderAt: 12 },
  rokok: { name: 'Rokok', unit: 'bungkus', buyPrice: 18000, sellPrice: 20000, reorderAt: 5 },
  'sabun mandi': { name: 'Sabun Mandi', unit: 'pcs', buyPrice: 2500, sellPrice: 3500, reorderAt: 6 },
  sampo: { name: 'Sampo', unit: 'pcs', buyPrice: 1000, sellPrice: 1500, reorderAt: 6 },
  susu: { name: 'Susu', unit: 'pcs', buyPrice: 4500, sellPrice: 5500, reorderAt: 6 },
  kecap: { name: 'Kecap', unit: 'botol', buyPrice: 12000, sellPrice: 14000, reorderAt: 2 },
  sambal: { name: 'Sambal', unit: 'botol', buyPrice: 8000, sellPrice: 10000, reorderAt: 2 },
  snack: { name: 'Snack', unit: 'pcs', buyPrice: 1500, sellPrice: 2000, reorderAt: 10 },
  permen: { name: 'Permen', unit: 'pcs', buyPrice: 400, sellPrice: 500, reorderAt: 20 },
  biskuit: { name: 'Biskuit', unit: 'pcs', buyPrice: 2000, sellPrice: 2500, reorderAt: 6 },
  roti: { name: 'Roti', unit: 'pcs', buyPrice: 4000, sellPrice: 5000, reorderAt: 6 },
  sarden: { name: 'Sarden', unit: 'kaleng', buyPrice: 9000, sellPrice: 11000, reorderAt: 3 },
  santan: { name: 'Santan', unit: 'pcs', buyPrice: 3000, sellPrice: 4000, reorderAt: 4 },
}

// Alias / kata sehari-hari → barang katalog
const ALIASES = [
  [/indomie|mi instan|mie goreng|mie rebus|mie kuah|\bmie\b|\bmi\b/, 'mie instan'],
  [/gula/, 'gula pasir'],
  [/kopi/, 'kopi sachet'],
  [/teh/, 'teh'],
  [/beras/, 'beras'],
  [/minyak/, 'minyak goreng'],
  [/telur|telor/, 'telur'],
  [/aqua|air mineral|air minum|le mineral|aqua galon/, 'air mineral'],
  [/rokok|jarum|surya|gudang garam|sampoerna/, 'rokok'],
  [/sabun/, 'sabun mandi'],
  [/sampo|shampo/, 'sampo'],
  [/susu/, 'susu'],
  [/kecap/, 'kecap'],
  [/sambal|saus|saos/, 'sambal'],
  [/snack|chiki|ciki|keripik|taro/, 'snack'],
  [/permen/, 'permen'],
  [/biskuit|wafer/, 'biskuit'],
  [/roti/, 'roti'],
  [/sarden/, 'sarden'],
  [/santan/, 'santan'],
]

/** Cari barang katalog dari potongan teks. Kembalikan id katalog atau null. */
export function matchItem(text) {
  const t = ` ${text.toLowerCase()} `
  for (const [re, id] of ALIASES) {
    if (re.test(t)) return id
  }
  return null
}

// ── Util ─────────────────────────────────────────────────────
function normalize(raw) {
  return raw
    .toLowerCase()
    .replace(/[“”"]/g, '')
    .replace(/(\d),(\d)/g, '$1.$2') // "1,5 juta" → "1.5 juta" (koma desimal)
    .replace(/[.](?=\d{3}\b)/g, '') // "34.000" → "34000" (pemisah ribuan; "2.5" tetap)
    .replace(/,/g, ' ')
    .replace(/[:;!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenize(text) {
  return normalize(text).split(' ').filter(Boolean)
}

/** Baca angka dari token ke-i: digit ("20", "2.5") atau kata ("dua puluh"). */
function readNumber(tokens, i) {
  const t = tokens[i]
  if (/^\d+(\.\d+)?$/.test(t)) return { value: parseFloat(t), used: 1 }
  if (/^\d+\.\d+$/.test(t)) return { value: parseFloat(t), used: 1 }
  return parseWordNumber(tokens, i)
}

// ── Parser per klausa ────────────────────────────────────────
/**
 * Urai satu klausa, mis. "jual 20 mie instan" atau "beli gula 2kg 34 ribu".
 * @param {string} clause — klausa yang sudah dinormalisasi
 * @param {string|null} inheritItem — barang dari klausa sebelumnya (untuk "sisa 5")
 * @returns {{kind, itemId, itemName, qty, unit, money, raw} | {kind:'unknown', raw, reason}}
 */
export function parseClause(clause, inheritItem = null) {
  const tokens = tokenize(clause)
  if (tokens.length === 0) return { kind: 'unknown', raw: clause, reason: 'kosong' }

  // 1. Kata kerja
  let kind = null
  let verbIdx = -1
  for (const [k, words] of Object.entries(VERBS)) {
    const idx = tokens.findIndex((t) => words.includes(t))
    if (idx !== -1) { kind = k; verbIdx = idx; break }
  }
  if (!kind) {
    // Tanpa kata kerja eksplisit: "20 mie instan" → anggap penjualan; "gula 2kg" → belanja?
    // Default aman: penjualan (paling umum dicatat).
    kind = 'sale'
  }
  if (kind === 'empty') {
    const itemId = matchItem(clause) || inheritItem
    if (!itemId) return { kind: 'unknown', raw: clause, reason: 'barang habis tidak dikenali' }
    return { kind: 'stock', itemId, itemName: CATALOG[itemId]?.name ?? itemId, qty: 0, unit: CATALOG[itemId]?.unit ?? 'pcs', money: null, raw: clause }
  }

  // 2. Uang: "34 ribu" / "125 ribu" / "rp 50000" / "1,5 juta" / "40rb"
  let money = null
  const moneyRe = /(\d+(?:\.\d+)?)\s*(ribu|rb|juta|jt)\b/
  let rest = normalize(clause)
  const m = rest.match(moneyRe)
  if (m) {
    const mult = m[2] === 'juta' || m[2] === 'jt' ? 1_000_000 : 1000
    money = Math.round(parseFloat(m[1]) * mult)
    rest = rest.replace(m[0], ' ')
  } else {
    // "rp 50000" / "50000 rupiah"
    const rp = rest.match(/\brp\s*(\d[\d.]*)\b/) || rest.match(/\b(\d[\d.]*)\s*rupiah\b/)
    if (rp) {
      money = Math.round(parseFloat(rp[1].replace(/\./g, '')))
      rest = rest.replace(rp[0], ' ')
    }
  }

  // 3. Jumlah + satuan dari sisa teks (token pertama yang berupa angka)
  const toks = tokenize(rest)
  let qty = null
  let unit = null
  let qtyIdx = -1
  let qtyUsed = 0
  for (let i = 0; i < toks.length; i++) {
    // "sebungkus", "sebotol", "sekilo" → 1 + satuan
    const seUnit = toks[i].match(/^se(bungkus|bks|botol|btl|kg|kilo|liter|ltr|pcs|dus|sachet|saset|gelas|kaleng|pack|lusin)$/)
    if (seUnit) {
      qty = 1
      unit = UNITS[seUnit[1]]
      qtyIdx = i; qtyUsed = 1
      break
    }
    // Angka menempel satuan: "2kg", "500ml", "3pcs"
    const glued = toks[i].match(/^(\d+(?:\.\d+)?)(kg|gram|gr|liter|ltr|ml|pcs|bungkus|bks|botol|btl|dus|sachet|saset|gelas|kaleng|pack|lusin)$/)
    if (glued) {
      qty = parseFloat(glued[1])
      unit = UNITS[glued[2]]
      qtyIdx = i; qtyUsed = 1
      break
    }
    const n = readNumber(toks, i)
    if (n) {
      qty = n.value
      qtyIdx = i; qtyUsed = n.used
      // Satuan tepat setelah angka
      const u = toks[i + n.used]
      if (u && UNITS[u]) unit = UNITS[u]
      break
    }
  }
  if (qty === null) {
    // "sisa telur" tanpa angka → tidak bisa dicatat
    return { kind: 'unknown', raw: clause, reason: 'tidak ada jumlah (angka)' }
  }

  // 4. Nama barang: sisa token setelah buang kata kerja, angka, satuan, pengisi
  const drop = new Set()
  if (verbIdx !== -1) {
    // kata kerja ada di toks asli (rest), cari posisinya
    const vi = toks.findIndex((t) => Object.values(VERBS).flat().includes(t))
    if (vi !== -1) drop.add(vi)
  }
  for (let k = qtyIdx; k < qtyIdx + qtyUsed; k++) drop.add(k)
  if (unit) {
    const ui = toks.findIndex((t, i) => i > qtyIdx && UNITS[t])
    if (ui !== -1) drop.add(ui)
  }
  const nameTokens = toks.filter((t, i) => !drop.has(i) && !FILLER.has(t) && t !== 'ribu' && t !== 'rb' && t !== 'juta' && t !== 'jt')
  const nameText = nameTokens.join(' ')
  let itemId = matchItem(nameText) || matchItem(clause)
  if (!itemId && inheritItem && nameText === '') itemId = inheritItem
  if (!itemId && inheritItem && kind === 'stock') itemId = inheritItem

  // Satuan akhir: dari parser, atau satuan default barang
  let baseUnit = unit ? unit.base : null
  let qtyBase = qty
  if (unit) qtyBase = qty * unit.factor
  if (itemId) {
    const cat = CATALOG[itemId]
    if (!baseUnit) baseUnit = cat.unit
    // Normalisasi satuan yang ekuivalen ke satuan katalog (mis. pcs↔bungkus untuk mie)
    if (baseUnit === 'pcs' && cat.unit === 'bungkus') baseUnit = 'bungkus'
    if (baseUnit === 'bungkus' && cat.unit === 'pcs') baseUnit = 'pcs'
  }
  if (!baseUnit) baseUnit = 'pcs'

  return {
    kind,
    itemId,
    itemName: itemId ? CATALOG[itemId].name : (nameText || 'barang'),
    qty: qtyBase,
    unit: baseUnit,
    money,
    raw: clause,
    unknownItem: !itemId,
  }
}

/**
 * Urai satu pesan lengkap (bisa banyak klausa dipisah koma / "dan").
 * @returns {{entries: Array, unknowns: Array}}
 */
export function parseMessage(text) {
  // Pisah klausa DULU (koma / "dan" / "terus" / "lalu"), baru normalisasi
  // tiap klausa — karena normalize() menghapus koma.
  const clauses = text
    .split(/,|\s+dan\s+|\s+terus\s+|\s+lalu\s+/i)
    .map((c) => c.trim())
    .filter(Boolean)
  const entries = []
  const unknowns = []
  let lastItem = null
  for (const clause of clauses) {
    const r = parseClause(clause, lastItem)
    if (r.kind === 'unknown') unknowns.push(r)
    else {
      entries.push(r)
      if (r.itemId) lastItem = r.itemId
    }
  }
  return { entries, unknowns }
}

/** Format Rupiah: 34000 → "Rp34.000" */
export function formatRp(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return 'Rp' + Math.round(n).toLocaleString('id-ID')
}

/** Format jumlah: 2.5 → "2,5" */
export function formatQty(n) {
  return Number.isInteger(n) ? String(n) : n.toLocaleString('id-ID', { maximumFractionDigits: 2 })
}

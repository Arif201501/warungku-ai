// ─────────────────────────────────────────────────────────────
// WarungKu AI — Penyimpanan lokal (localStorage, tanpa cloud)
// Semua data warung hanya ada di perangkat pengguna.
// ─────────────────────────────────────────────────────────────
import { DEMO_SEED, DEMO_CHAT_SEED } from './demoData.js'

const STATE_KEY = 'warungku-state-v1'
const CHAT_KEY = 'warungku-chat-v1'

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* abaikan, pakai demo */ }
  return structuredClone(DEMO_SEED)
}

export function saveState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state))
}

export function loadChat() {
  try {
    const raw = localStorage.getItem(CHAT_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* abaikan */ }
  return [...DEMO_CHAT_SEED]
}

export function saveChat(chat) {
  localStorage.setItem(CHAT_KEY, JSON.stringify(chat))
}

export function resetDemo() {
  localStorage.removeItem(STATE_KEY)
  localStorage.removeItem(CHAT_KEY)
  return { state: structuredClone(DEMO_SEED), chat: [...DEMO_CHAT_SEED] }
}

/** Ekspor seluruh data warung sebagai JSON (string). */
export function exportJson(state) {
  return JSON.stringify(
    {
      aplikasi: 'WarungKu AI',
      diekspor: new Date().toISOString(),
      warung: state.warungName,
      barang: Object.values(state.items),
      pembukuan: state.ledger,
    },
    null,
    2,
  )
}

/** Ekspor pembukuan sebagai CSV. */
export function exportCsv(state) {
  const head = 'tanggal;jenis;barang;jumlah;satuan;nominal_rp;laba_rp;catatan'
  const rows = state.ledger.map((e) => {
    const nominal = e.amount ?? 0
    const laba = e.type === 'sale' ? (e.amount || 0) - (e.cogs || 0) : ''
    const esc = (s) => String(s ?? '').replace(/;/g, ',').replace(/\n/g, ' ')
    return [
      new Date(e.date).toLocaleString('id-ID'),
      e.type === 'sale' ? 'penjualan' : e.type === 'purchase' ? 'belanja' : 'stok',
      esc(e.itemName), e.qty, e.unit, nominal, laba, esc(e.note),
    ].join(';')
  })
  return [head, ...rows].join('\n')
}

export function download(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

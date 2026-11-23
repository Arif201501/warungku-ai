// ─────────────────────────────────────────────────────────────
// WarungKu AI — Data demo "Warung Bu Siti"
// Dibangun relatif terhadap HARI INI, jadi demo selalu terlihat
// hidup: 6 hari transaksi + stok awal. Semua lewat parser + engine
// yang sama dengan yang dipakai aplikasi (bukan data karangan bebas).
// ─────────────────────────────────────────────────────────────
import { parseMessage } from './parser.js'
import { applyEntry } from './engine.js'

function at(daysAgo, hour, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, minute, 0, 0)
  return d
}

function seedState() {
  let state = {
    warungName: 'Warung Bu Siti',
    items: {},
    ledger: [],
  }
  const feed = (text, when) => {
    const { entries } = parseMessage(text)
    for (const e of entries) {
      const r = applyEntry(state, e, when)
      state = r.state
    }
  }

  // ── Stok awal (6 hari lalu, sebelum transaksi) ──
  feed('Beli mie instan 40 bungkus 112 ribu', at(6, 7))
  feed('Beli gula 5 kg 82 ribu', at(6, 7))
  feed('Beli kopi sachet 30 sachet 30 ribu', at(6, 7))
  feed('Beli teh 20 pcs 16 ribu', at(6, 7))
  feed('Beli beras 25 kg 300 ribu', at(6, 7))
  feed('Beli minyak goreng 6 liter 198 ribu', at(6, 7))
  feed('Beli telur 5 kg 130 ribu', at(6, 7))
  feed('Beli air mineral 24 botol 60 ribu', at(6, 7))
  feed('Beli rokok 10 bungkus 180 ribu', at(6, 7))
  feed('Beli sabun mandi 12 pcs 30 ribu', at(6, 7))
  feed('Beli sampo 12 pcs 12 ribu', at(6, 7))
  feed('Beli snack 20 pcs 30 ribu', at(6, 7))

  // ── Penjualan 6 hari lalu ──
  feed('Jual 12 mie instan 42 ribu', at(6, 9))
  feed('Jual kopi 8 sachet 12 ribu', at(6, 10))
  feed('Jual gula 1 kg 18 ribu', at(6, 11))
  feed('Jual air mineral 6 botol 21 ribu', at(6, 15))
  feed('Jual 4 mie instan', at(6, 18))

  // ── 5 hari lalu ──
  feed('Jual 10 mie instan 35 ribu', at(5, 8))
  feed('Jual telur 1 kg 29 ribu', at(5, 9))
  feed('Jual kopi 6 sachet 9 ribu', at(5, 10))
  feed('Jual beras 2 kg 27 ribu', at(5, 12))
  feed('Jual rokok 2 bungkus 40 ribu', at(5, 16))
  feed('Jual snack 5 pcs 10 ribu', at(5, 17))

  // ── 4 hari lalu ──
  feed('Jual 8 mie instan 28 ribu', at(4, 8))
  feed('Jual minyak goreng 1 liter 36 ribu', at(4, 9))
  feed('Jual teh 5 pcs 5 ribu', at(4, 10))
  feed('Jual air mineral 8 botol 28 ribu', at(4, 14))
  feed('Jual kopi 7 sachet', at(4, 16))

  // ── 3 hari lalu ──
  feed('Jual 15 mie instan 52 ribu', at(3, 8))
  feed('Jual gula 2 kg 36 ribu', at(3, 10))
  feed('Jual telur 2 kg 58 ribu', at(3, 11))
  feed('Jual rokok 3 bungkus 60 ribu', at(3, 15))
  feed('Jual sabun mandi 2 pcs 7 ribu', at(3, 17))
  feed('Beli mie instan 20 bungkus 56 ribu', at(3, 18))

  // ── 2 hari lalu ──
  feed('Jual 9 mie instan 31 ribu', at(2, 8))
  feed('Jual kopi 10 sachet 15 ribu', at(2, 9))
  feed('Jual beras 3 kg 40 ribu', at(2, 12))
  feed('Jual air mineral 5 botol', at(2, 15))
  feed('Jual snack 8 pcs 16 ribu', at(2, 16))

  // ── Kemarin ──
  feed('Jual 11 mie instan 38 ribu', at(1, 8))
  feed('Jual gula 1 kg 18 ribu', at(1, 9))
  feed('Jual kopi 6 sachet 9 ribu', at(1, 10))
  feed('Jual telur 1 kg 29 ribu', at(1, 11))
  feed('Jual rokok 1 bungkus 20 ribu', at(1, 16))
  feed('Jual teh 4 pcs 4 ribu', at(1, 17))

  // ── Hari ini (sebagian, supaya dashboard tidak kosong) ──
  feed('Jual 6 mie instan 21 ribu', at(0, 8))
  feed('Jual kopi 4 sachet 6 ribu', at(0, 9))
  feed('Jual air mineral 3 botol 10 ribu', at(0, 10))

  // ── Stok lambat yang disengaja: sampo & snack menumpuk ──
  // (sampo tidak pernah terjual dalam 6 hari → memicu aturan stok lambat)

  return state
}

export const DEMO_SEED = seedState()

export const DEMO_CHAT_SEED = [
  {
    role: 'agent',
    text: 'Halo Bu Siti! 👋 Saya WarungKu AI, agen pembukuan warung.\n\nCukup ketik catatan seperti biasa, contoh:\n• "Jual 20 mie instan, sisa 5 bungkus"\n• "Beli gula 2kg 34 ribu"\n\nSaya yang catat, hitung laba, dan ingatkan kalau stok mau habis. Semua data tersimpan di HP ini saja — tidak dikirim ke mana-mana.',
  },
  {
    role: 'agent',
    text: '📊 Ringkasan minggu ini sudah terisi dari contoh transaksi. Coba buka tab Dashboard & Stok, atau langsung ketik catatan baru di bawah.',
  },
]

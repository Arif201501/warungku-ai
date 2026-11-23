// WarungKu AI — Unit test parser + engine.
// Jalankan: npm test   (node scripts/parser-tests.mjs)
// Menguji kalimat warung NYATA seperti yang diketik pemilik warung.
import { parseMessage, parseClause } from '../src/lib/parser.js'
import { applyEntry, dayTotals, restockAlerts, slowStock, weeklySummary, suggestions } from '../src/lib/engine.js'
import { DEMO_SEED } from '../src/lib/demoData.js'

let passed = 0
let failed = 0
const check = (label, cond, extra = '') => {
  if (!cond) { console.error(`✗ FAIL: ${label} ${extra}`); failed++ }
  else { passed++; console.log(`✓ ${label}${extra ? ` — ${extra}` : ''}`) }
}
const eq = (a, b) => a === b

// ── 1. "Jual 20 mie instan, sisa 5 bungkus" ──
{
  const { entries, unknowns } = parseMessage('Jual 20 mie instan, sisa 5 bungkus')
  check('1a dua klausa terurai', entries.length === 2 && unknowns.length === 0, JSON.stringify(entries.map(e => [e.kind, e.itemId, e.qty])))
  check('1b penjualan 20 mie instan', entries[0].kind === 'sale' && entries[0].itemId === 'mie instan' && eq(entries[0].qty, 20))
  check('1c stok diset 5 (warisan barang)', entries[1].kind === 'stock' && entries[1].itemId === 'mie instan' && eq(entries[1].qty, 5))
}

// ── 2. "Beli gula 2kg 34 ribu" ──
{
  const e = parseClause('Beli gula 2kg 34 ribu')
  check('2 belanja gula 2kg Rp34.000', e.kind === 'purchase' && e.itemId === 'gula pasir' && eq(e.qty, 2) && e.unit === 'kg' && eq(e.money, 34000))
}

// ── 3. "Jual kopi 5 gelas 15 ribu" ──
{
  const e = parseClause('Jual kopi 5 gelas 15 ribu')
  check('3 jual kopi 5 gelas Rp15.000', e.kind === 'sale' && e.itemId === 'kopi sachet' && eq(e.qty, 5) && eq(e.money, 15000))
}

// ── 4. "Jual 3 indomie goreng 12 ribu" ──
{
  const e = parseClause('Jual 3 indomie goreng 12 ribu')
  check('4 alias indomie → mie instan', e.kind === 'sale' && e.itemId === 'mie instan' && eq(e.qty, 3) && eq(e.money, 12000))
}

// ── 5. "Beli beras 10 kg 125 ribu" ──
{
  const e = parseClause('Beli beras 10 kg 125 ribu')
  check('5 belanja beras 10kg Rp125.000', e.kind === 'purchase' && e.itemId === 'beras' && eq(e.qty, 10) && eq(e.money, 125000))
}

// ── 6. "Sisa telur 2 kg" ──
{
  const e = parseClause('Sisa telur 2 kg')
  check('6 stok telur diset 2kg', e.kind === 'stock' && e.itemId === 'telur' && eq(e.qty, 2) && e.unit === 'kg')
}

// ── 7. "Jual rokok 2 bungkus 40 ribu" ──
{
  const e = parseClause('Jual rokok 2 bungkus 40 ribu')
  check('7 jual rokok 2 bungkus Rp40.000', e.kind === 'sale' && e.itemId === 'rokok' && eq(e.qty, 2) && eq(e.money, 40000))
}

// ── 8. "Beli minyak goreng 2 liter 70 ribu" ──
{
  const e = parseClause('Beli minyak goreng 2 liter 70 ribu')
  check('8 belanja minyak 2 liter Rp70.000', e.kind === 'purchase' && e.itemId === 'minyak goreng' && eq(e.qty, 2) && eq(e.money, 70000))
}

// ── 9. "Jual air mineral 12 botol 36 ribu" ──
{
  const e = parseClause('Jual air mineral 12 botol 36 ribu')
  check('9 jual air mineral 12 botol Rp36.000', e.kind === 'sale' && e.itemId === 'air mineral' && eq(e.qty, 12) && eq(e.money, 36000))
}

// ── 10. "Mie habis" ──
{
  const e = parseClause('Mie habis')
  check('10 mie habis → stok 0', e.kind === 'stock' && e.itemId === 'mie instan' && eq(e.qty, 0))
}

// ── 11. "Jual 1 dus aqua 50 ribu" ──
{
  const e = parseClause('Jual 1 dus aqua 50 ribu')
  check('11 alias aqua → air mineral, 1 dus', e.kind === 'sale' && e.itemId === 'air mineral' && eq(e.qty, 1) && e.unit === 'dus' && eq(e.money, 50000))
}

// ── 12. "Beli sabun 6 pcs 18 ribu" + "Jual teh 10, sisa 3" ──
{
  const e1 = parseClause('Beli sabun 6 pcs 18 ribu')
  check('12a belanja sabun 6 pcs Rp18.000', e1.kind === 'purchase' && e1.itemId === 'sabun mandi' && eq(e1.qty, 6) && eq(e1.money, 18000))
  const { entries } = parseMessage('Jual teh 10, sisa 3')
  check('12b jual teh 10 + sisa 3 (warisan)', entries.length === 2 && entries[0].itemId === 'teh' && eq(entries[0].qty, 10) && entries[1].kind === 'stock' && eq(entries[1].qty, 3))
}

// ── 13. Kata bilangan & variasi ──
{
  const e1 = parseClause('Jual dua puluh mie instan')
  check('13a kata bilangan "dua puluh" = 20', e1.kind === 'sale' && eq(e1.qty, 20))
  const e2 = parseClause('Beli gula setengah kilo 9 ribu')
  check('13b "setengah kilo" = 0.5 kg', e2.kind === 'purchase' && eq(e2.qty, 0.5) && e2.unit === 'kg')
  const e3 = parseClause('Jual sebungkus rokok 20 ribu')
  check('13c "sebungkus" = 1 bungkus', e3.kind === 'sale' && eq(e3.qty, 1) && e3.unit === 'bungkus')
  const e4 = parseClause('Beli minyak goreng 50 liter 1,5 juta')
  check('13d "1,5 juta" = Rp1.500.000', e4.kind === 'purchase' && eq(e4.money, 1500000) && eq(e4.qty, 50))
}

// ── 14. Kalimat tak dikenal → unknown, bukan crash ──
{
  const { entries, unknowns } = parseMessage('halo apa kabar')
  check('14 kalimat tak dikenal → unknown', entries.length === 0 && unknowns.length === 1)
}

// ── Engine: ledger, laba, restock, stok lambat ──
{
  let state = { warungName: 'Tes', items: {}, ledger: [] }
  const feed = (text, when = new Date()) => {
    for (const e of parseMessage(text).entries) {
      const r = applyEntry(state, e, when)
      state = r.state
    }
  }
  feed('Beli mie instan 10 bungkus 28 ribu')
  check('E1 stok mie jadi 10 setelah beli', state.items['mie instan'].stock === 10)
  feed('Jual 4 mie instan 14 ribu')
  const t = dayTotals(state)
  check('E2 laba hari ini = 14000 − 4×2800 = 2800', t.profit === 2800, `laba=${t.profit}`)
  check('E3 stok mie tinggal 6', state.items['mie instan'].stock === 6)
  feed('Jual 6 mie instan')
  check('E4 stok 0 → peringatan danger', restockAlerts(state).some((a) => a.level === 'danger' && a.itemId === 'mie instan'))
  const s = suggestions(state)
  check('E5 saran berisi peringatan restock', s.some((x) => x.text.includes('HABIS')))
}

// ── Demo seed: Warung Bu Siti hidup ──
{
  const items = Object.keys(DEMO_SEED.items)
  check('D1 demo punya ≥10 barang', items.length >= 10, `${items.length} barang`)
  check('D2 demo punya ledger 6 hari+', DEMO_SEED.ledger.length >= 30, `${DEMO_SEED.ledger.length} entri`)
  const w = weeklySummary(DEMO_SEED, 7)
  check('D3 laba mingguan demo positif', w.totalProfit > 0, `Rp${w.totalProfit.toLocaleString('id-ID')}`)
  check('D4 demo punya stok lambat (sampo)', slowStock(DEMO_SEED).some((i) => i.id === 'sampo'))
  check('D5 demo punya peringatan restock', restockAlerts(DEMO_SEED).length > 0)
  const today = dayTotals(DEMO_SEED)
  check('D6 demo punya penjualan hari ini', today.sales > 0, `${today.sales} transaksi`)
}

console.log(`\n${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)

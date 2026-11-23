# WarungKu AI — Agen AI untuk Warung Indonesia

> Dibangun untuk **SLAY HACKS 2026** (Devpost, 7 Nov – 7 Des 2026).
> Deadline submit: **7 Des 2026 17:00 EST = 8 Des 2026 05:00 WIB**.

Jutaan pemilik warung di Indonesia mencatat dagangan dari ingatan atau buku
tulis. Akibatnya: kehabisan stok tanpa sadar, stok menumpuk, dan tidak tahu
laba harian. Tidak ada alat digital yang bicara bahasa mereka — Bahasa
Indonesia santai.

**WarungKu AI** adalah aplikasi web di mana pemilik warung mengetik Bahasa
Indonesia sehari-hari — *"Jual 20 mie instan, sisa 5 bungkus, beli gula 2kg
34 ribu"* — dan agen:

1. **Mengurai teks** jadi catatan terstruktur (penjualan, stok, belanja).
2. **Menyimpan pembukuan** (ledger) dan menghitung laba.
3. **Memberi saran proaktif**: peringatan restock, ringkasan laba
   harian/mingguan, stok lambat, saran harga sederhana.

## Kejujuran soal AI (penting — baca dulu)

Aplikasi ini **jujur soal mana bagian yang AI dan mana yang bukan**:

| Bagian | Cara kerja |
|---|---|
| Pencatatan, laba, restock, stok lambat | **Mesin deterministik** — parser Bahasa Indonesia + mesin penalaran berbasis aturan. Jalan **offline, tanpa API key, tanpa internet**. Inilah yang membuat demo selalu jalan. |
| Nasihat bebas ("Gimana naikin omzet?") | **Mode LLM Live (opsional)** — pengguna memasukkan API key-nya **sendiri** (OpenRouter gratis untuk Ernie, atau Gemini gratis). Tanpa key, aplikasi tetap jalan penuh. |

**Tidak ada API key apa pun di repo ini.** Key pengguna hanya tersimpan di
`localStorage` perangkatnya sendiri, tidak pernah dikirim ke server mana pun —
karena memang tidak ada server.

**Privasi / Responsible Use:** semua data warung tersimpan **lokal di
perangkat** (localStorage). Tanpa akun, tanpa cloud, tanpa tracking. Ekspor
data (JSON/CSV) dilakukan lokal dari browser.

## Fitur

- 💬 **Chat agen** — ketik catatan, agen membalas apa yang dicatat + saran.
  Chip contoh sekali ketuk. Kalimat yang tidak dipahami dijawab jujur
  ("aku belum paham") beserta contoh yang benar.
- 📊 **Dashboard pembukuan** — penjualan hari ini, laba hari ini (dengan
  margin), belanja hari ini, jumlah stok menipis, barang terlaris, saran agen
  beserta aturan yang memicunya.
- 📦 **Daftar stok + peringatan restock** — batas aman per barang, nilai stok,
  penanda stok lambat (tidak laku 7 hari).
- 🗓️ **Ringkasan mingguan** — grafik batang penjualan 7 hari, laba rata-rata,
  hari terbaik, riwayat pembukuan.
- 💾 **Reset demo + ekspor JSON/CSV** — data demo "Warung Bu Siti" sudah
  terisi (6 hari transaksi + stok awal) supaya juri langsung bisa coba tanpa
  mengetik apa pun.

## Cara menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build produksi → dist/
npm run preview  # sajikan hasil build
```

Persyaratan: Node.js 20+.

## Cara demo (untuk juri, 60 detik)

1. Buka aplikasi — data demo **Warung Bu Siti** sudah terisi.
2. Tab **Dashboard**: lihat laba hari ini, stok menipis, dan saran agen.
3. Tab **Agen**, ketik: `Jual 20 mie instan, sisa 5 bungkus` — lihat agen
   mencatat penjualan + mengoreksi stok + mengingatkan restock.
4. Ketik: `Beli gula 2kg 34 ribu` — lihat pengeluaran tercatat.
5. Tab **Stok**: sampo ditandai "lambat laku" (tidak terjual 7 hari).
6. Tab **Mingguan**: grafik 7 hari + laba rata-rata.
7. (Opsional) **Pengaturan → Mode AI Live**: tempel key OpenRouter/Gemini
   sendiri, lalu centang "Tanya AI Live" di chat dan tanya
   "Gimana cara naikin omzet warungku?"

## Test

```bash
npm test           # unit test parser + engine (31 cek, kalimat warung nyata)
npm run smoke      # cek dist/ + parser + secret scan di bundle
npm run scan-secrets  # pastikan tidak ada kredensial di repo
```

Parser diuji dengan 14+ kalimat warung nyata, termasuk: angka kata
("dua puluh"), "setengah kilo", "sebungkus", "1,5 juta", alias
("indomie" → mie instan, "aqua" → air mineral), dan klausa ganda
("Jual 20 mie instan, sisa 5 bungkus" — "sisa 5" mewarisi barang dari klausa
sebelumnya).

## Arsitektur

```
src/
  lib/
    parser.js    # Parser Bahasa Indonesia (angka, satuan, uang, kata kerja,
                 #   alias barang) — deterministik, tanpa dependensi
    engine.js    # Ledger, laba (penjualan − modal), aturan restock,
                 #   aturan stok lambat, ringkasan mingguan, saran
    demoData.js  # Seed "Warung Bu Siti" (dibangun lewat parser+engine yang sama)
    llm.js       # Mode LLM Live opsional (OpenRouter / Gemini, BYO key)
    store.js     # localStorage, ekspor JSON/CSV, reset demo
  components/
    Dashboard.jsx  StockList.jsx  Weekly.jsx  Settings.jsx
  App.jsx        # Shell: tab + chat
```

Stack: React 19 + Vite + Tailwind CSS 4. Static, tanpa backend —
bisa di-host di mana saja (GitHub Pages, Netlify, Vercel).

## Aturan penalaran (bisa dijelaskan ke juri)

- **Restock:** stok 0 → bahaya; stok ≤ batas aman barang → peringatan.
- **Laba:** penjualan − modal (harga modal dari katalog warung).
- **Stok lambat:** stok > 0 tapi tidak terjual 7 hari → sarankan turun harga /
  pajang di depan, beserta nilai modal yang mengendap.
- **Tren:** rata-rata laba 7 hari, hari terbaik, barang terlaris.

Semua saran di UI menampilkan aturan yang memicunya — tidak ada
tebak-tebakan yang disembunyikan.

## Lisensi

MIT — lihat [LICENSE](LICENSE).

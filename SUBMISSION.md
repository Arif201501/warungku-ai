# SUBMISSION — WarungKu AI (SLAY HACKS 2026)

## Nama proyek
**WarungKu AI — Agen AI untuk Warung Indonesia**

## Masalah
Jutaan pemilik warung di Indonesia mencatat dagangan dari ingatan atau buku
tulis. Mereka rugi karena tiga hal yang sebenarnya bisa dicegah:
- **Kehabisan stok** tanpa sadar (pelanggan pergi ke warung sebelah).
- **Stok menumpuk** — modal mengendap di barang yang tidak laku.
- **Tidak tahu laba harian** — tidak bisa membedakan warung yang untung
  dengan yang sebenarnya merugi.

Alat pembukuan yang ada terlalu rumit, berbahasa Inggris/formal, dan butuh
akun + internet. Pemilik warung butuh alat yang bicara seperti mereka
berbicara: Bahasa Indonesia santai.

## Solusi
Aplikasi web mobile-first, seluruh UI Bahasa Indonesia, tombol besar.
Pemilik warung mengetik seperti biasa:

> "Jual 20 mie instan, sisa 5 bungkus, beli gula 2kg 34 ribu"

Agen AI: (1) mengurai teks jadi catatan terstruktur, (2) menyimpan pembukuan
dan menghitung laba, (3) memberi saran proaktif — peringatan restock,
ringkasan laba harian/mingguan, stok lambat, saran harga sederhana.

**Pengguna target:** pemilik warung kelontong Indonesia (jutaan warung,
mayoritas belum terdigitalisasi).

## Implementasi AI — jujur dan berlapis
1. **Mesin deterministik (inti, offline):** parser Bahasa Indonesia
   (angka digit + kata bilangan, satuan, uang "ribu/juta", kata kerja
   jual/beli/sisa/habis, alias barang) + mesin penalaran berbasis aturan
   (restock, laba, stok lambat, tren). Jalan tanpa API key dan tanpa
   internet — demo tidak pernah gagal karena kuota atau jaringan.
2. **Mode LLM Live (opsional, BYO key):** pengguna memasukkan API key-nya
   sendiri (OpenRouter gratis untuk Ernie, atau Gemini gratis) untuk nasihat
   bebas berbahasa Indonesia. Key hanya tersimpan di localStorage perangkat
   pengguna. Tanpa key, aplikasi tetap jalan penuh.
3. **Responsible Use:** semua data lokal di perangkat (localStorage) — tanpa
   cloud, tanpa tracking, tanpa akun. Setiap saran menampilkan aturan yang
   memicunya. Kalimat yang tidak dipahami dijawab jujur, bukan dikarang.

## Kriteria juri — dipenuhi satu per satu
| Kriteria (bobot) | Bukti |
|---|---|
| **Inovasi & Orisinalitas 25%** | Parser Bahasa Indonesia warung (bukan chatbot generik): memahami "sebungkus", "setengah kilo", "1,5 juta", alias "indomie/aqua", klausa ganda dengan pewarisan barang. Agen yang "bicara bahasa warung" belum ada untuk segmen ini. |
| **Implementasi Teknis 25%** | React 19 + Vite + Tailwind 4, static tanpa backend. Parser + engine deterministik dengan 31 unit test (kalimat warung nyata). Build 0 error. Data demo dibangun lewat parser+engine yang sama (bukan data karangan). |
| **Dampak Dunia Nyata 20%** | Masalah nyata jutaan warung: rugi karena stok & buta laba. Solusi langsung terasa: ketik 1 kalimat → laba & peringatan restock muncul. Gratis, offline, tanpa akun — hambatan adopsi nyaris nol. |
| **Integrasi AI & Responsible Use 15%** | Dua lapis AI yang jujur: deterministik (inti) + LLM live opsional (BYO key). Data lokal, tanpa tracking, saran beraturan yang bisa dijelaskan, pengakuan jujur saat tidak paham. |
| **UX & Presentasi 15%** | Mobile-first, Bahasa Indonesia semua, tombol besar, chip contoh sekali ketuk, demo "Warung Bu Siti" langsung hidup (48 transaksi, 12 barang, 6 hari). README berisi skrip demo 60 detik. |

## Cara demo untuk juri (60 detik)
1. Buka demo — data **Warung Bu Siti** sudah terisi.
2. **Dashboard**: laba hari ini, stok menipis, saran agen + aturannya.
3. **Agen**, ketik: `Jual 20 mie instan, sisa 5 bungkus` → penjualan + koreksi stok + peringatan restock.
4. Ketik: `Beli gula 2kg 34 ribu` → pengeluaran tercatat.
5. **Stok**: sampo ditandai lambat laku (tidak terjual 7 hari).
6. **Mingguan**: grafik 7 hari + laba rata-rata.
7. **Pengaturan → Mode AI Live** (opsional): tempel key sendiri, tanya "Gimana naikin omzet warungku?"

## Yang sudah diverifikasi (diuji sendiri)
- `npm run build`: 0 error (Vite, 25 modul, 2,80 dtk).
- `npm test`: 31/31 lolos — parser 14+ kalimat nyata + engine (laba, restock, stok lambat) + data demo.
- `npm run smoke`: dist/ lengkap, index.html `lang="id"`, bundle JS tersaji.
- Runtime: `vite preview` → HTTP 200 untuk index + bundle (257.573 byte), judul + chip contoh ada di bundle.
- `npm run scan-secrets`: repo BERSIH — tidak ada API key/kredensial di mana pun.
- **Belum diuji:** render visual di browser sungguhan (tidak ada live browser di lingkungan build) dan panggilan LLM live (butuh key pengguna — sengaja tidak diuji dengan key apa pun). Keduanya dicatat sebagai kekurangan di bawah.
- Default model Gemini di `src/lib/llm.js` diperbarui 27 Nov 2026 ke
  `gemini-3.8-flash` — `gemini-2.0-flash` sudah pensiun (ditolak API Gemini).

## Sebelum submit (langkah deploy)
1. **Rebuild dulu sebelum deploy:** `dist/` saat ini dibuat 27 Nov 07:59,
   sebelum `base: '/warungku-ai/'` ditambahkan ke `vite.config.js` (08:05) —
   `dist/index.html` masih memakai path `/assets/...` (root), jadi deploy
   dari `dist/` ini ke GitHub Pages project site akan 404 untuk JS/CSS.
   Jalankan `npm run build` ulang setelah push, lalu deploy.
2. Push repo ke GitHub (`warungku-ai`), deploy ke GitHub Pages / Netlify /
   Vercel, isi URL live di bawah.
3. Cek visual di browser sungguhan (layout mobile + chat bubble), lalu rekam
   video demo 2–4 menit (lihat `demo-video-plan.md`) dan isi URL-nya di bawah.

## Kekurangan yang diketahui
1. **Belum ada verifikasi visual di browser sungguhan** — build + bundle + parser terverifikasi, tapi tampilan (layout mobile, chat bubble) belum dilihat mata di browser. Perlu dicek sebelum rekam video demo.
2. **Mode LLM live belum diuji end-to-end** — kodenya ada dan mengikuti format API OpenRouter/Gemini yang benar, tapi belum pernah dipanggil dengan key asli (tidak ada key yang dipakai selama pembangunan — sengaja).
3. **Harga katalog statis** — harga modal/jual 20 barang memakai harga realistis 2026 yang ditulis tangan; pemilik warung belum bisa mengedit harga dari UI (barang baru tercatat dengan harga 0 dan ditandai "harga belum diset").
4. **Satu warung per perangkat** — belum ada multi-warung; reset demo menghapus semua data.
5. **Parser belum menangani tanggal** ("kemarin jual 5 mie") — semua entri dicatat pada hari ini.

## Tautan
- Repo GitHub: https://github.com/Arif201501/warungku-ai *(repo dibuat 27 Nov 2026; push kode masih menunggu — lihat perintah push di laporan koordinator)*
- Demo yang jalan: *(diisi saat fase deploy)*
- Video demo 2–4 menit: *(fase lain — belum direkam)*

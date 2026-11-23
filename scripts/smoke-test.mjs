// WarungKu AI — Smoke test pasca-build.
// Jalankan: npm run smoke  (setelah npm run build)
// Memeriksa: dist/ ada & lengkap, parser lolos, tidak ada kredensial di dist.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

let failed = 0
const check = (label, cond, extra = '') => {
  if (!cond) { console.error(`✗ FAIL: ${label} ${extra}`); failed++ }
  else console.log(`✓ ${label}${extra ? ` — ${extra}` : ''}`)
}

check('dist/ ada', existsSync('dist'))
check('dist/index.html ada', existsSync('dist/index.html'))
const html = existsSync('dist/index.html') ? readFileSync('dist/index.html', 'utf8') : ''
check('index.html memuat /assets/ JS', /\/assets\/.*\.js/.test(html))
check('index.html berbahasa Indonesia', html.includes('lang="id"'))
const assets = existsSync('dist/assets') ? readdirSync('dist/assets') : []
check('dist/assets berisi bundle JS', assets.some((f) => f.endsWith('.js')), assets.join(', '))
check('dist/assets berisi CSS', assets.some((f) => f.endsWith('.css')))

// Parser + engine tetap lolos setelah build (impor langsung dari src)
const t = spawnSync('node', ['scripts/parser-tests.mjs'], { encoding: 'utf8' })
check('parser-tests lolos', t.status === 0, t.stdout?.trim().split('\n').pop() || t.stderr?.trim())

// Secret scan di dist + src (pola umum)
const secretRe = /(sk-[A-Za-z0-9]{20,}|sk-or-v1-[A-Za-z0-9]{10,}|AIza[0-9A-Za-z\-_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|ghp_[A-Za-z0-9]{20,})/
let hit = null
for (const f of ['dist/index.html', ...assets.map((a) => `dist/assets/${a}`)]) {
  try {
    const c = readFileSync(f, 'utf8')
    if (secretRe.test(c)) { hit = f; break }
  } catch { /* file biner, lewati */ }
}
check('tidak ada pola API key di dist/', !hit, hit ? `ketemu di ${hit}` : '')

console.log(failed === 0 ? '\nSmoke test LOLOS.' : `\nSmoke test GAGAL (${failed}).`)
process.exit(failed === 0 ? 0 : 1)

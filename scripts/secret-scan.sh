#!/usr/bin/env bash
# WarungKu AI — Secret scan.
# Jalankan: npm run scan-secrets
# Memastikan TIDAK ADA API key / kredensial / token di repo (src, scripts, docs).
# Pola yang dicari: OpenAI/Anthropic/OpenRouter/Gemini/GitHub/Slack key, password, private key.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== Secret scan: WarungKu AI =="
FOUND=0

# 1. Pola key umum (kecuali di file ini sendiri & contoh dokumentasi yang jelas-jelas placeholder)
grep -RInE --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git \
  -e 'sk-[A-Za-z0-9]{20,}' \
  -e 'sk-or-v1-[A-Za-z0-9]{10,}' \
  -e 'sk-ant-[A-Za-z0-9_-]{10,}' \
  -e 'AIza[0-9A-Za-z\-_]{20,}' \
  -e 'ghp_[A-Za-z0-9]{20,}' \
  -e 'github_pat_[A-Za-z0-9_]{10,}' \
  -e 'xox[baprs]-[A-Za-z0-9-]{10,}' \
  -e '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----' \
  . 2>/dev/null | grep -v 'scripts/secret-scan.sh' | grep -v 'sk-or-v1-\[PLACEHOLDER' || true

# 2. Kata kunci kredensial yang mencurigakan di luar konteks dokumentasi
grep -RInE --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git \
  -e '(api[_-]?key|apikey|secret|password|passwd|token)\s*[:=]\s*["'\''][^"'\'']{8,}["'\'']' \
  src scripts 2>/dev/null | grep -viE '(placeholder|contoh|example|your[_-]?key|masukkan|isi.*key|key kamu|key anda)' || true

echo ""
echo "== Cek selesai. Jika tidak ada baris temuan di atas, repo BERSIH. =="
echo "Catatan: satu-satunya tempat key boleh ada adalah localStorage di perangkat"
echo "pengguna (diisi sendiri lewat UI Pengaturan) — tidak pernah di repo."

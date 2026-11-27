// ─────────────────────────────────────────────────────────────
// WarungKu AI — Mode LLM Live (OPSIONAL, BYO key)
// Pengguna memasukkan API key-nya SENDIRI di Pengaturan. Key hanya
// disimpan di localStorage perangkat pengguna — TIDAK PERNAH dikirim
// ke repo, tidak pernah di-hardcode di kode mana pun.
// Tanpa key, aplikasi jalan penuh dengan mesin deterministik.
// ─────────────────────────────────────────────────────────────

export const LLM_PROVIDERS = {
  openrouter: {
    label: 'OpenRouter (gratis — Ernie)',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'baidu/ernie-4.5-21b-a3b-thinking',
    hint: 'Daftar gratis di openrouter.ai, buat key, lalu tempel di sini. Model Ernie gratis.',
  },
  gemini: {
    label: 'Google Gemini (gratis)',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    // Default diperbarui 27 Nov 2026: gemini-2.0-flash sudah pensiun
    // (API menolaknya); gemini-3.8-flash adalah pengganti yang disarankan API.
    defaultModel: 'gemini-3.8-flash',
    hint: 'Buat key gratis di Google AI Studio (aistudio.google.com), lalu tempel di sini.',
  },
}

const KEY_STORAGE = 'warungku-llm'

export function loadLlmSettings() {
  try {
    const raw = localStorage.getItem(KEY_STORAGE)
    if (!raw) return { provider: 'openrouter', model: '', apiKey: '' }
    return JSON.parse(raw)
  } catch {
    return { provider: 'openrouter', model: '', apiKey: '' }
  }
}

export function saveLlmSettings(s) {
  localStorage.setItem(KEY_STORAGE, JSON.stringify(s))
}

export function clearLlmSettings() {
  localStorage.removeItem(KEY_STORAGE)
}

/**
 * Tanya LLM dengan konteks ringkasan warung. Kembalikan teks jawaban.
 * Melempar Error dengan pesan ramah kalau gagal.
 */
export async function askLlm(question, contextSummary, settings) {
  const provider = LLM_PROVIDERS[settings.provider]
  if (!provider) throw new Error('Provider tidak dikenal.')
  if (!settings.apiKey) throw new Error('API key belum diisi. Isi dulu di Pengaturan → Mode AI Live.')
  const model = (settings.model || '').trim() || provider.defaultModel

  const system = [
    'Kamu adalah asisten warung kelontong Indonesia. Jawab dengan Bahasa Indonesia santai, singkat, dan praktis.',
    'Pemilik warung bukan akuntan — hindari istilah rumit. Beri saran yang bisa langsung dilakukan hari ini.',
    'Jangan mengarang angka. Pakai hanya angka dari ringkasan di bawah. Kalau tidak tahu, bilang tidak tahu.',
    '',
    'Ringkasan warung:',
    contextSummary,
  ].join('\n')

  if (settings.provider === 'gemini') {
    const url = provider.url.replace('{model}', encodeURIComponent(model))
    const res = await fetch(`${url}?key=${encodeURIComponent(settings.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${system}\n\nPertanyaan pemilik warung: ${question}` }] }],
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data?.error?.message || `Gemini error HTTP ${res.status}`)
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || ''
    if (!text) throw new Error('Gemini tidak mengembalikan jawaban.')
    return text
  }

  // OpenRouter (OpenAI-compatible)
  const res = await fetch(provider.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: question },
      ],
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error?.message || `OpenRouter error HTTP ${res.status}`)
  const text = data?.choices?.[0]?.message?.content || ''
  if (!text) throw new Error('Model tidak mengembalikan jawaban.')
  return text
}

import { useState } from 'react'
import { LLM_PROVIDERS, loadLlmSettings, saveLlmSettings, clearLlmSettings } from '../lib/llm.js'
import { exportJson, exportCsv, download } from '../lib/store.js'

export default function Settings({ state, onReset }) {
  const [llm, setLlm] = useState(loadLlmSettings)
  const [savedMsg, setSavedMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const save = () => {
    saveLlmSettings(llm)
    setSavedMsg('✅ Pengaturan AI Live disimpan di perangkat ini saja.')
    setTimeout(() => setSavedMsg(''), 4000)
  }

  const provider = LLM_PROVIDERS[llm.provider]

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">🤖 Mode AI Live (opsional)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Tanpa key pun aplikasi jalan penuh: semua pencatatan, laba, dan saran restock dihitung oleh{' '}
          <b>mesin deterministik</b> di perangkat ini (tanpa internet, tanpa API).
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Kalau mau nasihat bebas berbahasa Indonesia (mis. "Gimana cara naikin omzet?"), isi API key kamu sendiri di bawah.
          Key hanya tersimpan di localStorage perangkat ini — <b>tidak pernah dikirim ke server kami</b> (tidak ada server) dan tidak pernah masuk ke repo.
        </p>

        <label className="mt-3 block text-sm font-semibold">Provider</label>
        <select
          className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base"
          value={llm.provider}
          onChange={(e) => setLlm({ ...llm, provider: e.target.value, model: '' })}
        >
          {Object.entries(LLM_PROVIDERS).map(([key, p]) => (
            <option key={key} value={key}>{p.label}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">{provider.hint}</p>

        <label className="mt-3 block text-sm font-semibold">Model (kosongkan = default gratis)</label>
        <input
          className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base"
          value={llm.model}
          placeholder={provider.defaultModel}
          onChange={(e) => setLlm({ ...llm, model: e.target.value })}
        />

        <label className="mt-3 block text-sm font-semibold">API key kamu</label>
        <input
          type="password"
          className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base"
          value={llm.apiKey}
          placeholder="Tempel key di sini (tidak terlihat)"
          autoComplete="off"
          onChange={(e) => setLlm({ ...llm, apiKey: e.target.value })}
        />
        <div className="mt-3 flex gap-2">
          <button onClick={save} className="flex-1 rounded-xl bg-warung-700 px-4 py-3 font-bold text-white">
            Simpan
          </button>
          <button
            onClick={() => { clearLlmSettings(); setLlm({ provider: 'openrouter', model: '', apiKey: '' }); setSavedMsg('🗑️ Key AI Live dihapus dari perangkat ini.') }}
            className="rounded-xl border border-slate-300 px-4 py-3 font-bold"
          >
            Hapus key
          </button>
        </div>
        {savedMsg && <p className="mt-2 text-sm text-warung-700">{savedMsg}</p>}
        <p className="mt-2 text-xs text-slate-400">
          Status: {llm.apiKey ? 'AI Live AKTIF — tombol "Tanya AI Live" muncul di chat.' : 'AI Live NONAKTIF — agen menjawab dengan mesin deterministik.'}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">💾 Data &amp; privasi</h2>
        <p className="mt-1 text-sm text-slate-600">
          Semua data warung tersimpan <b>lokal di perangkat ini</b> (localStorage). Tidak ada akun, tidak ada cloud,
          tidak ada pelacakan. Menghapus data browser = menghapus data warung.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => download(`warungku-${new Date().toISOString().slice(0, 10)}.json`, exportJson(state))}
            className="rounded-xl bg-slate-800 px-4 py-3 font-bold text-white"
          >
            ⬇️ Ekspor JSON
          </button>
          <button
            onClick={() => download(`warungku-${new Date().toISOString().slice(0, 10)}.csv`, exportCsv(state), 'text/csv')}
            className="rounded-xl bg-slate-800 px-4 py-3 font-bold text-white"
          >
            ⬇️ Ekspor CSV
          </button>
        </div>
        <button
          onClick={() => {
            if (confirmReset) { onReset(); setConfirmReset(false) }
            else setConfirmReset(true)
          }}
          className="mt-2 w-full rounded-xl border border-red-300 px-4 py-3 font-bold text-red-600"
        >
          {confirmReset ? '⚠️ Ketuk lagi untuk reset ke demo Warung Bu Siti' : '🔄 Reset demo'}
        </button>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">ℹ️ Tentang</h2>
        <p className="mt-1 text-sm text-slate-600">
          WarungKu AI v1.0 — dibangun untuk SLAY HACKS 2026. Mesin inti: parser Bahasa Indonesia +
          mesin penalaran berbasis aturan (restock, laba, stok lambat). Mode LLM live opsional dengan key pengguna sendiri.
          Kode sumber: MIT License.
        </p>
      </section>
    </div>
  )
}

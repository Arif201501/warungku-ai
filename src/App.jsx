import { useEffect, useRef, useState } from 'react'
import { parseMessage } from './lib/parser.js'
import { applyEntry, agentReply, suggestions, EXAMPLE_PROMPTS, dayTotals, restockAlerts } from './lib/engine.js'
import { loadState, saveState, loadChat, saveChat, resetDemo } from './lib/store.js'
import { loadLlmSettings, askLlm } from './lib/llm.js'
import Dashboard from './components/Dashboard.jsx'
import StockList from './components/StockList.jsx'
import Weekly from './components/Weekly.jsx'
import Settings from './components/Settings.jsx'

const TABS = [
  { id: 'chat', label: '💬 Agen' },
  { id: 'dashboard', label: '📊 Dashboard' },
  { id: 'stok', label: '📦 Stok' },
  { id: 'mingguan', label: '🗓️ Mingguan' },
  { id: 'pengaturan', label: '⚙️ Pengaturan' },
]

function contextSummary(state) {
  const today = dayTotals(state)
  const alerts = restockAlerts(state)
  const items = Object.values(state.items)
    .map((i) => `${i.name}: ${i.stock} ${i.unit} (jual Rp${(i.sellPrice || 0).toLocaleString('id-ID')})`)
    .join('; ')
  return [
    `Warung: ${state.warungName}.`,
    `Hari ini: penjualan Rp${today.revenue.toLocaleString('id-ID')}, laba Rp${today.profit.toLocaleString('id-ID')}, belanja Rp${today.spend.toLocaleString('id-ID')}.`,
    `Stok: ${items}.`,
    alerts.length ? `Peringatan restock: ${alerts.map((a) => a.text).join(' ')}` : 'Tidak ada peringatan restock.',
  ].join('\n')
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [chat, setChat] = useState(loadChat)
  const [tab, setTab] = useState('chat')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [askAi, setAskAi] = useState(false)
  const [llmOn, setLlmOn] = useState(() => Boolean(loadLlmSettings().apiKey))
  const bottomRef = useRef(null)

  useEffect(() => { saveState(state) }, [state])
  useEffect(() => { saveChat(chat) }, [chat])
  useEffect(() => {
    if (tab === 'chat') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    } else {
      // Pindah tab non-chat: kembali ke atas supaya kartu pertama tidak terpotong
      window.scrollTo(0, 0)
    }
  }, [chat, tab])

  const pushChat = (msgs) => setChat((c) => [...c, ...msgs])

  const handleSend = async (rawText) => {
    const text = (rawText ?? input).trim()
    if (!text || busy) return
    setInput('')
    pushChat([{ role: 'user', text }])

    // ── Mode AI Live (LLM, opsional, BYO key) ──
    if (askAi) {
      setBusy(true)
      try {
        const settings = loadLlmSettings()
        const answer = await askLlm(text, contextSummary(state), settings)
        pushChat([{ role: 'agent', text: `🤖 [AI Live — ${settings.provider}]\n${answer}`, live: true }])
      } catch (err) {
        pushChat([{ role: 'agent', text: `⚠️ AI Live gagal: ${err.message}\n\nAku tetap bisa bantu dengan mesin biasa — coba ketik catatan seperti "Jual 5 mie instan".` }])
      } finally {
        setBusy(false)
      }
      return
    }

    // ── Jalur utama: mesin deterministik (offline, tanpa API) ──
    const { entries, unknowns } = parseMessage(text)
    let next = state
    const applied = []
    for (const e of entries) {
      const r = applyEntry(next, e)
      next = r.state
      applied.push(r.applied)
    }
    setState(next)
    if (applied.length === 0 && unknowns.length === 0) {
      pushChat([{ role: 'agent', text: 'Hmm, aku belum paham. Coba contoh: "Jual 5 mie instan" atau "Beli gula 2kg 34 ribu".' }])
    } else {
      pushChat([{ role: 'agent', text: agentReply(applied, unknowns, next) }])
    }
  }

  const handleReset = () => {
    const { state: s, chat: c } = resetDemo()
    setState(s)
    setChat(c)
    setTab('chat')
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-warung-800 bg-warung-700 px-4 py-3 text-white shadow">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold leading-tight">🏪 WarungKu AI</h1>
            <p className="text-xs text-white/80">{state.warungName} · Agen pembukuan warung · data lokal, tanpa cloud</p>
          </div>
          <span className="rounded-full bg-white/20 px-2 py-1 text-[11px] font-bold">
            {llmOn ? '🤖 AI Live siap' : '⚙️ Mesin offline'}
          </span>
        </div>
        <nav className="mt-3 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold ${
                tab === t.id ? 'bg-white text-warung-800' : 'bg-white/15 text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 px-3 py-4 pb-28">
        {tab === 'chat' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-warung-100 bg-warung-50 p-3 text-sm text-warung-900">
              <b>Cara pakai:</b> ketik catatan seperti biasa — "Jual 20 mie instan, sisa 5 bungkus" atau
              "Beli gula 2kg 34 ribu". Agen mencatat, menghitung laba, dan mengingatkan restock.
              Semua dihitung <b>offline di perangkat ini</b>.
            </div>

            {chat.map((m, i) => (
              <div key={i} className={`msg-in flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`chat-text max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-sm ${
                    m.role === 'user'
                      ? 'rounded-br-sm bg-warung-700 text-white'
                      : m.live
                        ? 'rounded-bl-sm border border-purple-200 bg-purple-50 text-slate-800'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {busy && (
              <div className="msg-in flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                  🤖 AI Live sedang berpikir…
                </div>
              </div>
            )}
            <div ref={bottomRef} />

            <div className="mt-2">
              <div className="mb-2 text-xs font-semibold text-slate-500">Coba contoh ini:</div>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => handleSend(p)}
                    className="rounded-full border border-warung-700/30 bg-white px-3 py-1.5 text-xs font-medium text-warung-800"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'dashboard' && <Dashboard state={state} />}
        {tab === 'stok' && <StockList state={state} />}
        {tab === 'mingguan' && <Weekly state={state} />}
        {tab === 'pengaturan' && <Settings state={state} onReset={handleReset} />}
      </main>

      {tab === 'chat' && (
        <footer className="fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-2xl border-t border-slate-200 bg-white px-3 py-3">
          {llmOn && (
            <label className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={askAi}
                onChange={(e) => setAskAi(e.target.checked)}
                className="h-4 w-4 accent-purple-600"
              />
              Tanya AI Live (pakai key kamu sendiri) — bukan pencatatan
            </label>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => { e.preventDefault(); handleSend() }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={askAi ? 'Tanya apa saja soal warungmu…' : 'Contoh: Jual 5 mie instan…'}
              className="min-w-0 flex-1 rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-warung-600"
              autoComplete="off"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-2xl bg-warung-700 px-5 py-3 text-base font-bold text-white disabled:opacity-40"
            >
              Kirim
            </button>
          </form>
          <p className="mt-1 text-center text-[11px] text-slate-400">
            Saran &amp; angka dihitung mesin deterministik di perangkat ini ·{' '}
            <button className="underline" onClick={() => { setLlmOn(Boolean(loadLlmSettings().apiKey)); setTab('pengaturan') }}>
              Atur AI Live
            </button>
          </p>
        </footer>
      )}
    </div>
  )
}

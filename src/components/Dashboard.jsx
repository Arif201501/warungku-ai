import { useMemo } from 'react'
import { dayTotals, restockAlerts, topSellers, suggestions } from '../lib/engine.js'
import { formatRp } from '../lib/parser.js'

function Card({ label, value, sub, tone = 'default' }) {
  const tones = {
    default: 'bg-white border-slate-200',
    green: 'bg-warung-700 text-white border-warung-700',
    red: 'bg-red-600 text-white border-red-600',
    amber: 'bg-amber-500 text-white border-amber-500',
  }
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${tones[tone]}`}>
      <div className={`text-sm ${tone === 'default' ? 'text-slate-500' : 'text-white/80'}`}>{label}</div>
      <div className="mt-1 text-2xl font-extrabold leading-tight">{value}</div>
      {sub && <div className={`mt-1 text-xs ${tone === 'default' ? 'text-slate-500' : 'text-white/80'}`}>{sub}</div>}
    </div>
  )
}

export default function Dashboard({ state }) {
  const today = useMemo(() => dayTotals(state), [state])
  const alerts = useMemo(() => restockAlerts(state), [state])
  const top = useMemo(() => topSellers(state, 7, 5), [state])
  const tips = useMemo(() => suggestions(state), [state])
  const lowCount = alerts.length

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Card label="Penjualan hari ini" value={formatRp(today.revenue)} sub={`${today.sales} transaksi`} tone="green" />
        <Card label="Laba hari ini" value={formatRp(today.profit)} sub={today.revenue > 0 ? `margin ${Math.round((today.profit / today.revenue) * 100)}%` : 'belum ada penjualan'} />
        <Card label="Belanja hari ini" value={formatRp(today.spend)} sub={`${today.purchases} kali kulak`} />
        <Card
          label="Stok menipis / habis"
          value={`${lowCount} barang`}
          sub={lowCount === 0 ? 'Semua stok aman 🎉' : 'Cek tab Stok untuk restock'}
          tone={lowCount === 0 ? 'default' : 'red'}
        />
      </div>

      {alerts.length > 0 && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <h2 className="font-bold text-red-800">🔔 Perlu perhatian</h2>
          <ul className="mt-2 space-y-1 text-sm text-red-900">
            {alerts.map((a) => (
              <li key={a.itemId}>• {a.text}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">🏆 Paling laku minggu ini</h2>
        {top.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Belum ada penjualan 7 hari terakhir.</p>
        ) : (
          <ol className="mt-2 space-y-2">
            {top.map((t, i) => (
              <li key={t.itemId} className="flex items-center justify-between text-sm">
                <span>
                  <span className="font-bold">{i + 1}. {t.name}</span>
                  <span className="text-slate-500"> — {t.qty} terjual</span>
                </span>
                <span className="font-semibold text-warung-700">{formatRp(t.revenue)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">💡 Saran agen (aturan, bukan tebak-tebakan)</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {tips.map((s, i) => (
            <li key={i} className="rounded-xl bg-slate-50 p-3">
              <span className={s.level === 'danger' ? 'text-red-700' : s.level === 'warn' ? 'text-amber-700' : s.level === 'ok' ? 'text-warung-700' : 'text-slate-700'}>
                {s.level === 'danger' ? '🔴 ' : s.level === 'warn' ? '🟡 ' : s.level === 'ok' ? '🟢 ' : 'ℹ️ '}
                {s.text}
              </span>
              <div className="mt-1 text-xs text-slate-400">{s.rule}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

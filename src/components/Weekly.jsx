import { useMemo } from 'react'
import { weeklySummary, topSellers } from '../lib/engine.js'
import { formatRp } from '../lib/parser.js'

export default function Weekly({ state }) {
  const week = useMemo(() => weeklySummary(state, 7), [state])
  const top = useMemo(() => topSellers(state, 7, 3), [state])
  const maxRevenue = Math.max(1, ...week.days.map((d) => d.revenue))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-xs text-slate-500">Penjualan 7 hari</div>
          <div className="mt-1 font-extrabold text-warung-700">{formatRp(week.totalRevenue)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-xs text-slate-500">Laba 7 hari</div>
          <div className="mt-1 font-extrabold text-warung-700">{formatRp(week.totalProfit)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-xs text-slate-500">Belanja 7 hari</div>
          <div className="mt-1 font-extrabold text-slate-800">{formatRp(week.totalSpend)}</div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">📊 Penjualan per hari</h2>
        <div className="mt-4 flex items-end gap-2" style={{ height: 140 }}>
          {week.days.map((d) => (
            <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
              <div className="text-[10px] font-semibold text-slate-600">{d.revenue > 0 ? formatRp(d.revenue).replace('Rp', '') : ''}</div>
              <div
                className="bar w-full rounded-t-lg bg-warung-600"
                style={{ height: `${Math.max(4, (d.revenue / maxRevenue) * 100)}px` }}
                title={`${d.label}: ${formatRp(d.revenue)}`}
              />
              <div className="text-center text-[10px] leading-tight text-slate-500">{d.label}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Rata-rata laba <b>{formatRp(week.avgDailyProfit)}/hari</b>
          {week.bestDay && week.bestDay.revenue > 0 && (
            <> · Hari terbaik: <b>{week.bestDay.label}</b> ({formatRp(week.bestDay.revenue)})</>
          )}
          .
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">🧾 Riwayat pembukuan (terbaru dulu)</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {[...state.ledger].reverse().slice(0, 30).map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
              <div>
                <div className="font-medium">{e.note}</div>
                <div className="text-xs text-slate-400">{new Date(e.date).toLocaleString('id-ID')}</div>
              </div>
              <div className={`whitespace-nowrap font-semibold ${e.type === 'sale' ? 'text-warung-700' : e.type === 'purchase' ? 'text-red-600' : 'text-slate-500'}`}>
                {e.type === 'sale' ? `+${formatRp(e.amount)}` : e.type === 'purchase' ? `−${formatRp(Math.abs(e.amount || 0))}` : 'stok'}
              </div>
            </li>
          ))}
          {state.ledger.length === 0 && <li className="text-slate-500">Belum ada catatan.</li>}
        </ul>
      </section>

      {top.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-bold">🏆 Terlaris minggu ini</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {top.map((t) => (
              <li key={t.itemId}>• {t.name} — {t.qty} terjual, {formatRp(t.revenue)}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

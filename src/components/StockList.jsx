import { useMemo } from 'react'
import { restockAlerts, slowStock } from '../lib/engine.js'
import { formatRp, formatQty } from '../lib/parser.js'

export default function StockList({ state }) {
  const alerts = useMemo(() => {
    const m = {}
    for (const a of restockAlerts(state)) m[a.itemId] = a
    return m
  }, [state])
  const slow = useMemo(() => new Set(slowStock(state).map((i) => i.id)), [state])
  const items = useMemo(
    () => Object.values(state.items).sort((a, b) => (a.stock - a.reorderAt) - (b.stock - b.reorderAt)),
    [state],
  )

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">
        {items.length} barang tercatat. Urutan: yang paling butuh restock di atas.
        Batas aman tiap barang mengikuti pola belanja warung (mis. mie instan: 10 bungkus).
      </p>
      {items.map((item) => {
        const alert = alerts[item.id]
        const isSlow = slow.has(item.id)
        return (
          <div
            key={item.id}
            className={`rounded-2xl border bg-white p-4 shadow-sm ${alert?.level === 'danger' ? 'border-red-400' : alert ? 'border-amber-400' : 'border-slate-200'}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold">{item.name}</div>
                <div className="text-xs text-slate-500">
                  Modal {formatRp(item.buyPrice)} · Jual {formatRp(item.sellPrice)} · Laba/satuan {formatRp((item.sellPrice || 0) - (item.buyPrice || 0))}
                  {item.custom ? ' · barang baru (harga belum diset)' : ''}
                </div>
              </div>
              <div className="text-right">
                <div className={`text-xl font-extrabold ${item.stock <= 0 ? 'text-red-600' : item.stock <= item.reorderAt ? 'text-amber-600' : 'text-warung-700'}`}>
                  {formatQty(item.stock)} <span className="text-sm font-medium text-slate-500">{item.unit}</span>
                </div>
                <div className="text-xs text-slate-400">nilai stok {formatRp(item.stock * (item.buyPrice || 0))}</div>
              </div>
            </div>
            {(alert || isSlow) && (
              <div className="mt-2 space-y-1 text-sm">
                {alert && <div className={alert.level === 'danger' ? 'text-red-700' : 'text-amber-700'}>🔔 {alert.text}</div>}
                {isSlow && <div className="text-slate-600">🐢 Lambat laku: tidak terjual 7 hari terakhir. Pertimbangkan turun harga / pajang di depan.</div>}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

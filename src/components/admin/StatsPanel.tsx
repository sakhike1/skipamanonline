import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { skip } from '../../lib/skipApi';
import { card } from './ui';

type Stats = {
  topProducts: { name: string; sold: number }[];
  lowStock: { variantId: string; product: string; size: string; color: string; stock: number }[];
  newCustomers7d: number;
  ordersToShip: number;
};

/** Low stock and best sellers from the last 30 days. Shows nothing if the numbers cannot be loaded. */
export default function StatsPanel() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => { skip.get<Stats>('/admin/stats').then(setS).catch(() => undefined); }, []);
  if (!s) return null;
  return (
    <section className={`${card} grid gap-6 sm:grid-cols-2 lg:col-span-full`}>
      <div>
        <h2 className="text-lg font-bold">Best sellers, last 30 days</h2>
        {s.topProducts.length === 0 ? <p className="mt-2 text-sm text-[#6b5a73]">No paid orders yet.</p> : (
          <ol className="mt-3 space-y-2">
            {s.topProducts.map((p, i) => (
              <li key={p.name} className="flex items-center justify-between rounded-[1.25rem] bg-[#f4f1f6] px-4 py-2.5 text-sm">
                <span className="truncate font-semibold">{i + 1}. {p.name}</span><span className="tabular-nums text-[#513a5c]">{p.sold} sold</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs text-[#6b5a73]">{s.newCustomers7d} new customers this week · {s.ordersToShip} orders to ship</p>
      </div>
      <div>
        <h2 className="text-lg font-bold">Running low</h2>
        {s.lowStock.length === 0 ? <p className="mt-2 text-sm text-[#6b5a73]">Everything is well stocked.</p> : (
          <ul className="mt-3 space-y-2">
            {s.lowStock.slice(0, 6).map((v) => (
              <li key={v.variantId} className="flex items-center justify-between rounded-[1.25rem] bg-[#f4f1f6] px-4 py-2.5 text-sm">
                <span className="truncate">{v.product} · {v.size} · {v.color}</span>
                <span className={`font-bold tabular-nums ${v.stock === 0 ? 'text-red-700' : 'text-[#7a4a00]'}`}>{v.stock === 0 ? 'Sold out' : `${v.stock} left`}</span>
              </li>
            ))}
          </ul>
        )}
        <Link to="/admin/products" className="mt-3 inline-block text-xs font-semibold underline underline-offset-2">Restock in Products</Link>
      </div>
    </section>
  );
}

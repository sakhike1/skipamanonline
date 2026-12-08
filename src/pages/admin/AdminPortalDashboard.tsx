import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { adminApi, day, isSale, rand, STATUS_LABEL, type AdminOrder, type OrderStatus } from '../../services/adminApi';
import StatsPanel from '../../components/admin/StatsPanel';
import { Badge, card, pillDark, pillLight, Status, useLoad } from '../../components/admin/ui';

const loadAll = async () => {
  const [orders, quotes, tickets, subscribers] = await Promise.all([
    adminApi.orders(),
    adminApi.designRequests(),
    adminApi.tickets(),
    adminApi.subscribers(),
  ]);
  return { orders, quotes, tickets, subscribers };
};

// Stages still to be worked on, light to dark as an order moves along
const PIPELINE: { status: OrderStatus; color: string }[] = [
  { status: 'PENDING_PAYMENT', color: '#ff8a3d' },
  { status: 'PAID', color: '#b9adfb' },
  { status: 'IN_PRODUCTION', color: '#8a73f8' },
  { status: 'PACKED', color: '#5b3df5' },
  { status: 'SHIPPED', color: '#3f27c4' },
  { status: 'OUT_FOR_DELIVERY', color: '#2a1887' },
];

const headline = (orders: AdminOrder[]) => {
  const count = (s: OrderStatus) => orders.filter((o) => o.status === s).length;
  const say = (n: number, text: string) => `${n} ${n === 1 ? 'order is' : 'orders are'} ${text}`;
  if (count('PAID')) return { text: say(count('PAID'), 'paid and waiting for production'), status: 'PAID' };
  if (count('PACKED')) return { text: say(count('PACKED'), 'packed and ready to ship'), status: 'PACKED' };
  if (count('IN_PRODUCTION')) return { text: say(count('IN_PRODUCTION'), 'in production'), status: 'IN_PRODUCTION' };
  if (count('PENDING_PAYMENT')) return { text: say(count('PENDING_PAYMENT'), 'waiting for payment'), status: 'PENDING_PAYMENT' };
  return { text: 'You are all caught up.', status: 'all' };
};

/** Sales for each of the last seven days, oldest first. */
const week = (orders: AdminOrder[]) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const sales = orders.filter((o) => isSale(o) && new Date(o.createdAt).toDateString() === key);
    return {
      key,
      name: d.toLocaleDateString('en-ZA', { weekday: 'short' }),
      count: sales.length,
      cents: sales.reduce((s, o) => s + o.totalCents, 0),
    };
  });

const WeekChart: React.FC<{ orders: AdminOrder[] }> = ({ orders }) => {
  const days = week(orders);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.cents), 1);
  const best = days.reduce((b, d, i) => (d.cents > days[b].cents ? i : b), 0);
  const shown = hover ?? (days[best].cents ? best : 6);
  const total = days.reduce((s, d) => s + d.cents, 0);

  return (
    <section className={card} aria-label="Sales in the last seven days">
      <h2 className="text-lg font-bold">Sales this week</h2>
      <p className="mt-2 text-4xl font-black tracking-tight">{rand(total)}</p>
      <p className="text-xs text-[#6b5a73]">
        {days[shown].name}: {rand(days[shown].cents)} from {days[shown].count} {days[shown].count === 1 ? 'order' : 'orders'}
      </p>
      <div className="mt-5 flex h-40 items-end gap-2" aria-hidden onPointerLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2" onPointerEnter={() => setHover(i)}>
            <div
              className="w-full rounded-t-xl rounded-b-[4px] transition-colors"
              style={{ height: `${Math.max(3, (d.cents / max) * 100)}%`, backgroundColor: i === shown ? '#ff8a3d' : '#ddd6fb' }}
            />
            <span className="text-[11px] text-[#6b5a73]">{d.name}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>Sales by day</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.name}</th>
              <td>{rand(d.cents)}</td>
              <td>{d.count} orders</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

const AdminPortalDashboard: React.FC = () => {
  const { data, error, reload } = useLoad(loadAll, 30000);
  if (!data) return <Status error={error} loading={!error} onRetry={reload} />;

  const { orders, quotes, tickets, subscribers } = data;
  const hero = headline(orders);
  const open = PIPELINE.map((p) => ({ ...p, count: orders.filter((o) => o.status === p.status).length }));
  const openTotal = open.reduce((s, p) => s + p.count, 0);
  const revenue = orders.filter(isSale).reduce((s, o) => s + o.totalCents, 0);
  const newQuotes = quotes.filter((q) => q.status === 'NEW').length;
  const openTickets = tickets.filter((t) => t.status !== 'RESOLVED').length;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="relative flex min-h-[18rem] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#5b3df5] to-[#8b3fd9] p-6 text-white">
        <svg aria-hidden viewBox="0 0 300 300" className="absolute inset-0 h-full w-full" fill="none" stroke="white" strokeOpacity="0.28">
          <circle cx="40" cy="20" r="110" />
          <circle cx="170" cy="250" r="180" />
          <circle cx="250" cy="190" r="22" />
          <circle cx="215" cy="55" r="2.5" fill="white" />
          <circle cx="30" cy="150" r="2.5" fill="white" />
        </svg>
        <div className="relative flex items-start justify-between">
          <span className="rounded-full border border-white/50 px-4 py-1.5 text-xs font-semibold">Up next</span>
          <Link
            to={`/admin/orders?status=${hero.status}`}
            aria-label="Open these orders"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/50 transition hover:bg-white hover:text-[#5b3df5]"
          >
            <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
        <p className="relative text-3xl font-medium leading-tight tracking-tight">{hero.text}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">Order pipeline</h2>
        <p className="mt-2 text-4xl font-black tracking-tight">{openTotal}</p>
        <p className="text-xs text-[#6b5a73]">open orders</p>
        <div className="mt-5 flex h-2 gap-0.5" aria-hidden>
          {openTotal === 0 && <span className="flex-1 rounded-full bg-[#eeebf0]" />}
          {open.filter((p) => p.count).map((p) => (
            <span key={p.status} className="rounded-full" style={{ flex: p.count, backgroundColor: p.color }} />
          ))}
        </div>
        <ul className="mt-4 space-y-1">
          {open.map((p) => (
            <li key={p.status}>
              <Link to={`/admin/orders?status=${p.status}`} className="flex items-center gap-2 rounded-full px-2 py-1.5 text-sm hover:bg-[#f4f1f6]">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="mr-auto">{STATUS_LABEL[p.status]}</span>
                <span className="font-bold tabular-nums">{p.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <WeekChart orders={orders} />

      <section className={`${card} lg:col-span-2`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Latest orders</h2>
          <Link to="/admin/orders" className={pillLight}>
            View all
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-[#6b5a73]">No orders yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#211527]/[0.07]">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id}>
                <Link to={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 py-3 transition hover:opacity-70">
                  <span className="font-bold">#{o.number}</span>
                  <span className="mr-auto min-w-0 truncate text-sm text-[#6b5a73]">
                    {o.user.name} · {day(o.createdAt)}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">{rand(o.totalCents)}</span>
                  <Badge status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <h2 className="text-lg font-bold">Waiting on you</h2>
        {[
          { to: '/admin/tickets?tab=design', name: 'New design quotes', value: newQuotes },
          { to: '/admin/tickets?tab=support', name: 'Open support tickets', value: openTickets },
          { to: '/admin/subscribers', name: 'Newsletter subscribers', value: subscribers.filter((s) => s.active).length },
        ].map((t) => (
          <Link key={t.name} to={t.to} className="flex items-center justify-between rounded-[1.25rem] bg-[#f4f1f6] px-4 py-3 transition hover:bg-[#ebe5ef]">
            <span className="text-sm font-semibold">{t.name}</span>
            <span className="text-2xl font-black tabular-nums">{t.value}</span>
          </Link>
        ))}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <p className="text-xs text-[#6b5a73]">
            Total sales <span className="font-bold text-[#211527]">{rand(revenue)}</span>
          </p>
          <button type="button" onClick={() => void reload()} className={pillDark}>
            Refresh
          </button>
        </div>
        <Status error={error} loading={false} onRetry={reload} />
      </section>
      <StatsPanel />
    </div>
  );
};

export default AdminPortalDashboard;

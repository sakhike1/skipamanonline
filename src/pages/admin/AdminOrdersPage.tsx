import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminApi, day, rand, STATUS_LABEL, type OrderStatus } from '../../services/adminApi';
import { Badge, card, field, PageTitle, pill, Status, useLoad } from '../../components/admin/ui';

const AdminOrdersPage: React.FC = () => {
  const { data, error, reload } = useLoad(adminApi.orders, 30000);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const filter = params.get('status') ?? 'all';
  const orders = data ?? [];

  const q = search.trim().toLowerCase().replace(/^#/, '');
  const shown = orders.filter(
    (o) =>
      (filter === 'all' || o.status === filter) &&
      (!q || String(o.number).includes(q) || o.user.name.toLowerCase().includes(q) || o.user.email.toLowerCase().includes(q)),
  );

  const filters = ['all', ...(Object.keys(STATUS_LABEL) as OrderStatus[])];

  return (
    <>
      <PageTitle title="Orders" hint="Open an order to move it to its next stage.">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Order number, name or email"
          aria-label="Search orders"
          className={`${field} sm:w-72`}
        />
      </PageTitle>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by stage">
        {filters.map((f) => {
          const count = f === 'all' ? orders.length : orders.filter((o) => o.status === f).length;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setParams(f === 'all' ? {} : { status: f }, { replace: true })}
              className={`${pill} whitespace-nowrap ${filter === f ? 'bg-[#5b3df5] text-white' : 'bg-white text-[#211527] ring-1 ring-[#211527]/10'}`}
            >
              {f === 'all' ? 'All' : STATUS_LABEL[f as OrderStatus]}
              <span className="tabular-nums opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      <Status error={error} loading={!data && !error} onRetry={reload} />

      {data && shown.length === 0 && <p className={`${card} text-sm text-[#6b5a73]`}>No orders match.</p>}

      <ul className="space-y-3">
        {shown.map((o) => (
          <li key={o.id}>
            <Link
              to={`/admin/orders/${o.id}`}
              className="grid items-center gap-3 rounded-[1.5rem] bg-white px-5 py-4 ring-1 ring-[#211527]/[0.07] transition hover:ring-[#5b3df5]/60 sm:grid-cols-[6rem_minmax(0,1fr)_8rem_10rem]"
            >
              <span className="text-xl font-black">#{o.number}</span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{o.user.name}</span>
                <span className="block truncate text-xs text-[#6b5a73]">
                  {day(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} items · {o.user.email}
                </span>
              </span>
              <span className="font-bold tabular-nums">{rand(o.totalCents)}</span>
              <span className="sm:justify-self-end">
                <Badge status={o.status} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
};

export default AdminOrdersPage;

import React from 'react';
import { Download } from 'lucide-react';
import { adminApi, day, type Subscriber } from '../../services/adminApi';
import { card, PageTitle, pillDark, pillLight, Status, useLoad } from '../../components/admin/ui';
import { useToast } from '../../components/ui/ToastProvider';

/** A leading = + - @ would run as a formula when the file is opened in a spreadsheet. */
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

const exportCsv = (rows: Subscriber[]) => {
  const csv = ['email,source,subscribed', ...rows.map((r) => [r.email, r.source ?? '', r.createdAt].map(cell).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const AdminSubscribersPage: React.FC = () => {
  const { data, error, reload } = useLoad(adminApi.subscribers);
  const { showToast } = useToast();
  const rows = data ?? [];
  const active = rows.filter((r) => r.active);

  const toggle = async (r: Subscriber) => {
    try {
      await adminApi.setSubscribed(r.id, !r.active);
      showToast(r.active ? 'Unsubscribed.' : 'Subscribed again.', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save.', 'error');
    }
    await reload();
  };

  return (
    <>
      <PageTitle title="Newsletter" hint={`${active.length} active ${active.length === 1 ? 'subscriber' : 'subscribers'}`}>
        <button type="button" className={pillDark} disabled={active.length === 0} onClick={() => exportCsv(active)}>
          <Download size={16} aria-hidden />
          Export CSV
        </button>
      </PageTitle>
      <Status error={error} loading={!data && !error} onRetry={reload} />
      {data && (
        <section className={card}>
          {rows.length === 0 ? (
            <p className="text-sm text-[#6b5a73]">No subscribers yet.</p>
          ) : (
            <ul className="divide-y divide-[#211527]/[0.07]">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className={`mr-auto min-w-0 break-all font-semibold ${r.active ? '' : 'text-[#6b5a73] line-through'}`}>{r.email}</span>
                  <span className="text-xs text-[#6b5a73]">
                    {r.source ?? 'website'} · {day(r.createdAt)}
                  </span>
                  <button type="button" className={pillLight} onClick={() => void toggle(r)}>
                    {r.active ? 'Unsubscribe' : 'Subscribe again'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
};

export default AdminSubscribersPage;

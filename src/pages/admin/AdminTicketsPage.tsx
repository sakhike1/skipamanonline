import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi, day } from '../../services/adminApi';
import { Badge, card, label, PageTitle, pill, Status, useLoad } from '../../components/admin/ui';
import { useToast } from '../../components/ui/ToastProvider';

const QUOTE_STATUSES = ['NEW', 'QUOTED', 'APPROVED', 'IN_PRODUCTION', 'DONE', 'DECLINED'];
const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

const loadBoth = async () => {
  const [quotes, tickets] = await Promise.all([adminApi.designRequests(), adminApi.tickets()]);
  return { quotes, tickets };
};

type Row = {
  id: string;
  title: string;
  who: string;
  email: string;
  phone?: string | null;
  body: string;
  link?: string | null;
  files?: Array<{ label: string; url: string }>;
  status: string;
  createdAt: string;
};

const AdminTicketsPage: React.FC = () => {
  const { data, error, reload } = useLoad(loadBoth);
  const { showToast } = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'support' ? 'support' : 'design';

  const rows: Row[] =
    tab === 'design'
      ? (data?.quotes ?? []).map((q) => ({
          id: q.id, title: 'Design quote', who: q.name, email: q.email, phone: q.phone,
          body: q.summary, link: q.designLink, files: q.files, status: q.status, createdAt: q.createdAt,
        }))
      : (data?.tickets ?? []).map((t) => ({
          id: t.id,
          title: `SKT-${String(t.number).padStart(5, '0')} · ${t.subject}`,
          who: t.name, email: t.email,
          body: `${t.message}${t.orderNumber ? `\n\nAbout order #${t.orderNumber}` : ''}`,
          status: t.status, createdAt: t.createdAt,
        }));
  const statuses = tab === 'design' ? QUOTE_STATUSES : TICKET_STATUSES;

  const change = async (id: string, status: string) => {
    try {
      await (tab === 'design' ? adminApi.setDesignStatus(id, status) : adminApi.setTicketStatus(id, status));
      showToast('Saved.', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save.', 'error');
    }
    await reload();
  };

  return (
    <>
      <PageTitle title="Requests" hint="Design quotes and support tickets from customers. Reply by email.">
        <div className="flex gap-2" role="tablist" aria-label="Request type">
          {[
            { id: 'design', name: `Design quotes ${data ? data.quotes.length : ''}` },
            { id: 'support', name: `Support ${data ? data.tickets.length : ''}` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setParams({ tab: t.id }, { replace: true })}
              className={`${pill} ${tab === t.id ? 'bg-[#5b3df5] text-white' : 'bg-white text-[#211527] ring-1 ring-[#211527]/10'}`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </PageTitle>

      <Status error={error} loading={!data && !error} onRetry={reload} />
      {data && rows.length === 0 && <p className={`${card} text-sm text-[#6b5a73]`}>Nothing here yet.</p>}

      <ul className="grid gap-4 lg:grid-cols-2">
        {rows.map((r) => (
          <li key={r.id} className={`${card} flex flex-col`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-bold">{r.title}</h2>
              <Badge status={r.status} />
            </div>
            <p className="mt-1 text-xs text-[#6b5a73]">
              {r.who} · {day(r.createdAt)}
              {r.phone ? ` · ${r.phone}` : ''}
            </p>
            <p className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-[1.25rem] bg-[#f4f1f6] p-4 text-sm">{r.body}</p>
            {r.files && r.files.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3" aria-label="Files from the customer">
                {r.files.map((f) => (
                  <li key={f.url}>
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="block w-24 text-center text-xs font-semibold text-[#5b3df5] underline">
                      <img src={f.url} alt="" loading="lazy" className="mb-1 h-24 w-24 rounded-xl bg-[#d9d4de] object-contain" />
                      {f.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
              <a href={`mailto:${r.email}`} className="break-all text-sm font-semibold text-[#5b3df5] underline">
                {r.email}
              </a>
              {r.link && /^https?:\/\//.test(r.link) && (
                <a href={r.link} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#5b3df5] underline">
                  Open design
                </a>
              )}
              <select
                value={r.status}
                onChange={(e) => void change(r.id, e.target.value)}
                aria-label={`Status of ${r.title} from ${r.who}`}
                className="ml-auto rounded-full border border-[#211527]/15 bg-white px-3 py-2 text-sm font-semibold"
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};

export default AdminTicketsPage;

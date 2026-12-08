// Shared look of the admin portal: soft canvas, rounded white cards, pill controls.
import React, { useCallback, useEffect, useState } from 'react';
import { STATUS_LABEL, type OrderStatus } from '../../services/adminApi';

export const card = 'rounded-[1.75rem] bg-white p-5 ring-1 ring-[#211527]/[0.07] sm:p-6';
export const pill =
  'inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5] disabled:cursor-not-allowed disabled:opacity-40';
export const pillDark = `${pill} bg-[#211527] text-white hover:bg-[#37243f]`;
export const pillLight = `${pill} border border-[#211527]/15 bg-white text-[#211527] hover:border-[#211527]/50`;
export const field =
  'w-full rounded-full border border-[#211527]/15 bg-white px-4 py-2.5 text-sm text-[#211527] outline-none placeholder:text-[#211527]/40 focus:border-[#5b3df5] focus:ring-2 focus:ring-[#5b3df5]/20';

const BADGE: Record<string, string> = {
  amber: 'bg-[#fff0d6] text-[#7a4a00]',
  blue: 'bg-[#e8e3ff] text-[#3b26a8]',
  green: 'bg-[#dcf5e7] text-[#12603a]',
  grey: 'bg-[#eeebf0] text-[#513a5c]',
};
const TONE: Record<string, string> = {
  PENDING_PAYMENT: 'amber',
  NEW: 'amber',
  OPEN: 'amber',
  DELIVERED: 'green',
  DONE: 'green',
  RESOLVED: 'green',
  CANCELLED: 'grey',
  DECLINED: 'grey',
};

export const label = (status: string) =>
  STATUS_LABEL[status as OrderStatus] ?? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ');

export const Badge: React.FC<{ status: string }> = ({ status }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${BADGE[TONE[status] ?? 'blue']}`}>
    {label(status)}
  </span>
);

export const PageTitle: React.FC<{ title: string; hint?: string; children?: React.ReactNode }> = ({ title, hint, children }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-3xl font-black tracking-[-0.035em] text-[#211527] sm:text-4xl">{title}</h1>
      {hint && <p className="mt-1 text-sm text-[#6b5a73]">{hint}</p>}
    </div>
    {children}
  </div>
);

/** Loads data once, again on reload(), and every `everyMs` while the tab is visible if given. */
export function useLoad<T>(load: () => Promise<T>, everyMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setError(null);
      setData(await load());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load this page.');
    }
  }, [load]);
  useEffect(() => {
    void reload();
    if (!everyMs) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void reload();
    }, everyMs);
    return () => window.clearInterval(timer);
  }, [reload, everyMs]);
  return { data, error, reload };
}

export const Status: React.FC<{ error: string | null; loading: boolean; onRetry: () => void }> = ({ error, loading, onRetry }) => {
  if (error)
    return (
      <div className={`${card} mb-4 flex flex-wrap items-center justify-between gap-3`} role="alert">
        <p className="text-sm text-red-700">{error}</p>
        <button type="button" onClick={onRetry} className={pillLight}>
          Try again
        </button>
      </div>
    );
  return loading ? (
    <p className="py-10 text-center text-sm text-[#6b5a73]" role="status">
      Loading…
    </p>
  ) : null;
};

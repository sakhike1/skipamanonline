import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Brush, CheckCircle2, AlertCircle, Heart, KeyRound, LogOut, Mail, Package, Pencil, Phone, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { skip } from '../lib/skipApi';
import ReferralCard from '../components/profile/ReferralCard';
import LoyaltyCard from '../components/profile/LoyaltyCard';
import MyDesignsCard from '../components/profile/MyDesignsCard';
import { favouriteIds, listOrders, myDesignRequests, type MyDesignRequest } from '../services/shopApi';

type Notice = { type: 'success' | 'error'; text: string };

const REQUEST_STATUS: Record<string, { label: string; tone: string }> = {
  NEW: { label: 'Received', tone: 'bg-[#f3eff5] text-[#513a5c]' },
  QUOTED: { label: 'Quote ready', tone: 'bg-[#f2ceff]/70 text-[#211527]' },
  APPROVED: { label: 'Approved', tone: 'bg-emerald-100 text-emerald-800' },
  IN_PRODUCTION: { label: 'In production', tone: 'bg-sky-100 text-sky-800' },
  DONE: { label: 'Ready', tone: 'bg-emerald-100 text-emerald-800' },
  DECLINED: { label: 'Not taken on', tone: 'bg-red-50 text-red-700' },
};

/** The summary is plain text written by the studio or branding form: pick a readable title and detail line. */
function describeRequest(summary: string) {
  const lines = summary.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const studio = lines[0] === 'Design Studio request';
  const title = studio ? `Design Studio: ${(lines[1] ?? '').replace(/^Garment:\s*/, '')}` : lines[0] ?? 'Design request';
  const detail = lines.find((l) => l.startsWith('Quantities:'))?.replace(/^Quantities:\s*/, '');
  return { title, detail };
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'designs', label: 'Designs' },
  { id: 'security', label: 'Security' },
] as const;
type Tab = (typeof TABS)[number]['id'];

/** The tab lives in the address (#rewards), so links and the back button work. */
const tabFrom = (hash: string): Tab => {
  const h = hash.replace('#', '');
  if (h === 'design-requests') return 'designs';
  return TABS.find((t) => t.id === h)?.id ?? 'overview';
};

const fieldLabel = 'text-[11px] font-semibold uppercase tracking-[0.16em] text-[#211527]/50';
const inputClass =
  'mt-2 block w-full rounded-2xl border border-[#211527]/15 bg-white px-4 py-3 text-[15px] text-[#211527] placeholder:text-[#211527]/35 outline-none transition focus:border-[#211527]/50 focus:ring-4 focus:ring-[#f2ceff]/70 disabled:opacity-60';

const ProfilePage: React.FC = () => {
  const { user, isAuthenticated, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const tab = tabFrom(useLocation().hash);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [requests, setRequests] = useState<MyDesignRequest[] | null>(null);
  const [counts, setCounts] = useState<{ orders: number | null; favourites: number | null }>({ orders: null, favourites: null });

  const reset = () => {
    if (!user) return;
    setForm({ firstName: user.firstName || '', lastName: user.lastName || '', phone: user.phone || '' });
  };

  useEffect(reset, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real numbers from the backend; if either request fails we simply hide that figure.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    listOrders()
      .then((o) => !cancelled && setCounts((c) => ({ ...c, orders: o.length })))
      .catch(() => undefined);
    favouriteIds()
      .then((f) => !cancelled && setCounts((c) => ({ ...c, favourites: f.length })))
      .catch(() => undefined);
    myDesignRequests()
      .then((r) => !cancelled && setRequests(r))
      .catch(() => !cancelled && setRequests([]));
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const initials = useMemo(
    () => `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || (user?.email?.[0] ?? '?').toUpperCase(),
    [user],
  );

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = `${form.firstName} ${form.lastName}`.trim();
    if (!name) return setNotice({ type: 'error', text: 'Please enter your name.' });
    setSaving(true);
    setNotice(null);
    try {
      await skip.patch('/auth/me', { name, phone: form.phone.trim() || null });
      await refreshUser();
      setEditing(false);
      setNotice({ type: 'success', text: 'Your details have been updated.' });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Could not save your details. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    reset();
    setEditing(false);
    setNotice(null);
  };

  if (!isAuthenticated || !user) {
    return (
      <main className="grid min-h-svh place-items-center bg-[#f3eff5] px-4 pt-24">
        <div className="max-w-sm rounded-[2rem] bg-white p-8 text-center shadow-[0_30px_80px_-40px_rgba(33,21,39,0.45)] ring-1 ring-[#211527]/10">
          <h1 className="text-xl font-semibold tracking-tight text-[#211527]">Sign in to see your profile</h1>
          <Link to="/login?next=/profile" className="mt-5 inline-flex rounded-full bg-[#211527] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#33203f]">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  const fullName = `${user.firstName} ${user.lastName}`.trim() || 'Your account';
  const memberSince = new Date(user.createdAt).toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' });

  const stat = (to: string, icon: React.ReactNode, label: string, value: number | null) => (
    <Link
      to={to}
      className="group flex items-center justify-between rounded-3xl bg-white p-5 ring-1 ring-[#211527]/10 transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-30px_rgba(33,21,39,0.5)]"
    >
      <div className="flex items-center gap-4">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f3eff5] text-[#211527]">{icon}</span>
        <div>
          <p className="text-2xl font-semibold leading-none tracking-tight text-[#211527]">{value ?? '–'}</p>
          <p className="mt-1.5 text-sm text-[#6b5a73]">{label}</p>
        </div>
      </div>
      <ArrowUpRight className="h-5 w-5 text-[#211527]/30 transition group-hover:text-[#211527]" aria-hidden />
    </Link>
  );

  const row = (icon: React.ReactNode, label: string, value: string | undefined) => (
    <div className="flex items-start gap-4 py-4">
      <span className="mt-0.5 text-[#211527]/40">{icon}</span>
      <div className="min-w-0">
        <p className={fieldLabel}>{label}</p>
        <p className={`mt-1.5 break-words text-[15px] ${value ? 'text-[#211527]' : 'text-[#211527]/40'}`}>{value || 'Not added yet'}</p>
      </div>
    </div>
  );

  return (
    <main className="min-h-svh bg-[#f3eff5] px-4 pb-20 pt-24 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Identity */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_80px_-45px_rgba(33,21,39,0.5)] ring-1 ring-[#211527]/10"
        >
          <div className="h-24 bg-[linear-gradient(120deg,#ffd4c4,#fad0e1,#f2ceff,#cfdcff)] sm:h-28" aria-hidden />
          <div className="px-6 sm:px-9">
            <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-5">
                <div
                  className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-[#211527] text-3xl font-semibold tracking-tight text-white ring-4 ring-white sm:h-28 sm:w-28 sm:text-4xl"
                  aria-hidden
                >
                  {initials}
                </div>
                <div className="pb-1">
                  <h1 className="text-2xl font-semibold tracking-tight text-[#211527] sm:text-3xl">{fullName}</h1>
                  <p className="mt-1 text-sm text-[#6b5a73]">
                    {user.role === 'admin' ? 'Administrator' : 'Customer'} · Member since {memberSince}
                  </p>
                </div>
              </div>
              {!editing && (
                <button
                  type="button"
                  onClick={() => {
                    setNotice(null);
                    setEditing(true);
                    navigate('#overview', { replace: true });
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#211527]/20 bg-white px-5 py-2.5 text-sm font-semibold text-[#211527] transition hover:bg-[#211527] hover:text-white"
                >
                  <Pencil className="h-4 w-4" aria-hidden /> Edit details
                </button>
              )}
            </div>
            <nav aria-label="Profile sections" className="-mx-2 mt-6 flex gap-1 overflow-x-auto border-t border-[#211527]/[0.07] py-3">
              {TABS.map((t) => (
                <Link
                  key={t.id}
                  to={`#${t.id}`}
                  replace
                  aria-current={tab === t.id ? 'page' : undefined}
                  className={`relative shrink-0 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${tab === t.id ? 'text-white' : 'text-[#6b5a73] hover:text-[#211527]'}`}
                >
                  {tab === t.id && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-full bg-[#211527]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{t.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </motion.section>

        {notice && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-3 rounded-2xl px-5 py-3.5 text-sm ${
              notice.type === 'success' ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-red-50 text-red-800 ring-1 ring-red-200'
            }`}
          >
            {notice.type === 'success' ? <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> : <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />}
            {notice.text}
          </div>
        )}

        {tab === 'overview' && (
        <>
        {/* Quick links with real numbers */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="grid gap-4 sm:grid-cols-2"
        >
          {stat('/orders', <Package className="h-5 w-5" aria-hidden />, 'Orders', counts.orders)}
          {stat('/wishlist', <Heart className="h-5 w-5" aria-hidden />, 'Saved favourites', counts.favourites)}
        </motion.div>

        {/* Details */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_-55px_rgba(33,21,39,0.5)] ring-1 ring-[#211527]/10 sm:p-9"
        >
          <h2 className="text-lg font-semibold tracking-tight text-[#211527]">Personal details</h2>

          {editing ? (
            <form onSubmit={save} className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="firstName" className={fieldLabel}>First name</label>
                  <input id="firstName" name="firstName" value={form.firstName} onChange={onChange} autoComplete="given-name" required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="lastName" className={fieldLabel}>Last name</label>
                  <input id="lastName" name="lastName" value={form.lastName} onChange={onChange} autoComplete="family-name" className={inputClass} />
                </div>
              </div>
              <div>
                <label htmlFor="phone" className={fieldLabel}>Mobile number</label>
                <input id="phone" name="phone" type="tel" value={form.phone} onChange={onChange} autoComplete="tel" placeholder="082 123 4567" className={inputClass} />
                <p className="mt-2 text-xs text-[#6b5a73]">We use this to send you order updates on WhatsApp.</p>
              </div>
              <div>
                <p className={fieldLabel}>Email</p>
                <p className="mt-2 rounded-2xl bg-[#f3eff5] px-4 py-3 text-[15px] text-[#211527]/70">{user.email}</p>
                <p className="mt-2 text-xs text-[#6b5a73]">Your email is your sign-in and can't be changed here.</p>
              </div>
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={cancel} disabled={saving} className="rounded-full border border-[#211527]/20 px-6 py-3 text-sm font-semibold text-[#211527] transition hover:bg-[#f3eff5] disabled:opacity-60">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="rounded-full bg-[#211527] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#33203f] disabled:opacity-60">
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-2 divide-y divide-[#211527]/10">
              {row(<Mail className="h-5 w-5" aria-hidden />, 'Email', user.email)}
              {row(<Phone className="h-5 w-5" aria-hidden />, 'Mobile number', user.phone)}
            </div>
          )}
        </motion.section>
        </>
        )}

        {tab === 'rewards' && (
          <div className="[&>section:first-child]:mt-0">
            <LoyaltyCard />
            <ReferralCard />
          </div>
        )}

        {tab === 'designs' && (
        <>
        <div className="[&>section]:mt-0">
          <MyDesignsCard />
        </div>

        {/* Design requests */}
        <motion.section
          id="design-requests"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="scroll-mt-28 rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_-55px_rgba(33,21,39,0.5)] ring-1 ring-[#211527]/10 sm:p-9"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#211527]">
              <Brush className="h-5 w-5 text-[#211527]/50" aria-hidden /> Design requests
            </h2>
            <Link to="/design-studio" className="text-sm font-semibold text-[#211527] underline underline-offset-4">
              Open Design Studio
            </Link>
          </div>
          {requests === null ? (
            <p className="mt-5 text-sm text-[#6b5a73]">Loading…</p>
          ) : requests.length === 0 ? (
            <p className="mt-5 text-sm text-[#6b5a73]">
              Quotes you request from the Design Studio will appear here, so you can follow them from "received" to "ready".
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#211527]/10">
              {requests.map((r) => {
                const { title, detail } = describeRequest(r.summary);
                const st = REQUEST_STATUS[r.status] ?? { label: r.status, tone: 'bg-[#f3eff5] text-[#513a5c]' };
                return (
                  <li key={r.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[#211527]">{title}</p>
                      <p className="mt-0.5 text-sm text-[#6b5a73]">
                        {r.reference} · {new Date(r.createdAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {detail ? ` · ${detail}` : ''}
                      </p>
                    </div>
                    <span className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.section>
        </>
        )}

        {tab === 'security' && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_-55px_rgba(33,21,39,0.5)] ring-1 ring-[#211527]/10 sm:p-9"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#211527]">
            <ShieldCheck className="h-5 w-5 text-[#211527]/50" aria-hidden /> Security
          </h2>
          <div className="mt-2 divide-y divide-[#211527]/10">
            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <KeyRound className="mt-0.5 h-5 w-5 text-[#211527]/40" aria-hidden />
                <div>
                  <p className="text-[15px] font-medium text-[#211527]">Password</p>
                  <p className="text-sm text-[#6b5a73]">We'll email you a link to choose a new one.</p>
                </div>
              </div>
              <Link to="/forgot-password" className="inline-flex items-center justify-center rounded-full border border-[#211527]/20 px-5 py-2.5 text-sm font-semibold text-[#211527] transition hover:bg-[#211527] hover:text-white">
                Change password
              </Link>
            </div>
            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <LogOut className="mt-0.5 h-5 w-5 text-[#211527]/40" aria-hidden />
                <div>
                  <p className="text-[15px] font-medium text-[#211527]">Sign out</p>
                  <p className="text-sm text-[#6b5a73]">End your session on this device.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="inline-flex items-center justify-center rounded-full border border-[#211527]/20 px-5 py-2.5 text-sm font-semibold text-[#211527] transition hover:bg-[#211527] hover:text-white"
              >
                Sign out
              </button>
            </div>
          </div>
        </motion.section>
        )}
      </div>
    </main>
  );
};

export default ProfilePage;

import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import AuthShell, { authInputClass, authButtonClass } from '../components/auth/AuthShell';
import { skip, ApiError } from '../lib/skipApi';

const ResetPasswordPage: React.FC = () => {
  const token = useSearchParams()[0].get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError('Your password needs at least 8 characters.');
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      await skip.post('/auth/reset-password', { token, password }, false);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <AuthShell mode="signin" hideTabs title="Link not valid" subtitle="This reset link is incomplete.">
        <Link to="/forgot-password" className={authButtonClass}>Request a new link</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell mode="signin" hideTabs title={done ? 'Password updated' : 'Choose a new password'} subtitle={done ? 'You can now sign in with your new password.' : 'Use at least 8 characters.'}>
      {done ? (
        <div className="space-y-4 text-center" role="status">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-6 w-6" aria-hidden /></span>
          <p className="text-sm text-[#513a5c]">For your security, you've been signed out on all devices.</p>
          <Link to="/login" className={authButtonClass}>Go to sign in</Link>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={submit}>
          <label htmlFor="new-password" className="sr-only">New password</label>
          <div className="relative">
            <input id="new-password" type={show ? 'text' : 'password'} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authInputClass} placeholder="New password" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-4 flex items-center text-[#211527]/50 transition-colors hover:text-[#211527]">
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          <label htmlFor="confirm-password" className="sr-only">Confirm new password</label>
          <input id="confirm-password" type={show ? 'text' : 'password'} required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={authInputClass} placeholder="Confirm new password" />
          {error && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error} {error.includes('expired') && <Link to="/forgot-password" className="font-semibold underline">Request a new link</Link>}
            </div>
          )}
          <button type="submit" disabled={busy} className={`${authButtonClass} mt-2`}>{busy ? 'Saving…' : 'Update password'}</button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPasswordPage;

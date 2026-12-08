import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MailCheck } from 'lucide-react';
import AuthShell, { authInputClass, authButtonClass } from '../components/auth/AuthShell';
import { skip, ApiError } from '../lib/skipApi';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await skip.post('/auth/forgot-password', { email: email.trim() }, false);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell mode="signin" hideTabs title="Forgot your password?" subtitle="Enter your email and we'll send you a link to choose a new one.">
      {sent ? (
        <div className="space-y-4 text-center" role="status">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#f2ceff]/60 text-[#211527]">
            <MailCheck className="h-6 w-6" aria-hidden />
          </span>
          <p className="text-sm text-[#513a5c]">
            If an account exists for <strong className="text-[#211527]">{email.trim()}</strong>, a reset link is on its way. It's valid for 1 hour.
          </p>
          <Link to="/login" className={authButtonClass}>Back to sign in</Link>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={submit}>
          <label htmlFor="forgot-email" className="sr-only">Email address</label>
          <div className="relative">
            <input id="forgot-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInputClass} placeholder="Enter your email" />
            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#211527]/50"><Mail className="h-5 w-5" aria-hidden /></span>
          </div>
          {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <button type="submit" disabled={busy} className={`${authButtonClass} mt-2`}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <p className="pt-1 text-center text-sm text-[#6b5a73]">
            Remembered it? <Link to="/login" className="font-semibold text-[#211527] underline">Sign in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPasswordPage;

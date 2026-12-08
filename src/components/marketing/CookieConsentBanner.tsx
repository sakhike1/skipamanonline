import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import {
  hasRecordedConsent,
  setConsent,
} from '../../lib/analytics';

export default function CookieConsentBanner() {
  const [open, setOpen] = useState(() => !hasRecordedConsent());

  if (!open) return null;

  const chooseNecessary = () => {
    setConsent('necessary_only');
    setOpen(false);
  };

  const chooseAll = () => {
    setConsent('all');
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-[100] rounded-2xl border border-white/10 bg-neutral-950/95 px-4 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md sm:inset-x-0 sm:bottom-0 sm:rounded-none sm:border-x-0 sm:border-b-0 sm:py-4 md:py-5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-desc"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-8">
        <div className="flex min-w-0 flex-1 gap-3">
          <Cookie className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" aria-hidden />
          <div className="min-w-0">
            <p id="cookie-consent-title" className="text-sm font-semibold text-white">
              Cookies &amp; marketing preferences
            </p>
            <p id="cookie-consent-desc" className="mt-0.5 text-xs leading-snug text-white/75 sm:hidden">
              Essential cookies keep the store working. Accept all to allow analytics.{' '}
              <Link to="/privacy" className="font-medium text-white underline underline-offset-2">
                Privacy
              </Link>
            </p>
            <p className="mt-1 hidden text-sm leading-relaxed text-white/75 sm:block">
              We use essential cookies to run the store (cart, sign-in, security). If you choose &quot;Accept all&quot;, we may load
              analytics and advertising tools (Google Analytics, Meta Pixel) to measure traffic and campaigns. See our{' '}
              <Link to="/privacy" className="font-medium text-white underline underline-offset-2 hover:text-white/90">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link to="/terms" className="font-medium text-white underline underline-offset-2 hover:text-white/90">
                Terms
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={chooseNecessary}
            className="rounded-full border border-white/20 bg-transparent px-4 py-2.5 text-sm font-semibold sm:px-5 text-white transition hover:bg-white/10"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={chooseAll}
            className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold sm:px-5 text-neutral-950 transition hover:bg-neutral-100"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}

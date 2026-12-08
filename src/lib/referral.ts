// A friend's share link looks like https://skipaman.co.za/register?ref=SKIP-ABC123.
// We remember the code in this browser until their first order, so signing up and shopping later still counts.
const KEY = 'skipaman:ref';
const CODE = /^[A-Z0-9-]{4,40}$/;

export function captureReferral() {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref')?.trim().toUpperCase();
    if (ref && CODE.test(ref)) localStorage.setItem(KEY, ref);
  } catch { /* storage blocked: the code can still be typed at checkout */ }
}

export const storedReferral = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const clearReferral = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
export const shareLink = (code: string) => `${window.location.origin}/register?ref=${encodeURIComponent(code)}`;

captureReferral();

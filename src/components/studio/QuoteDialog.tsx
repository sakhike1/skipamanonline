import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { skip } from '../../lib/skipApi';
import { estimateQuote, type QuoteEstimate } from '../../services/shopApi';

export type QuoteFile = { field: 'front' | 'back' | 'logo'; blob: Blob; name: string };

type Props = {
  garment: string;
  /** Studio garment id (tee, hoodie...) and the sides that carry a design; used for the instant price. */
  garmentId: string;
  sides: string[];
  colour: string;
  sizes: string[];
  /** Plain-text description of what is on each side. */
  design: string;
  /** Link that reopens the design; left out when too long to store. */
  designLink: string;
  /** Pictures of the design and any uploaded logos, made when the request is sent. */
  getFiles: () => Promise<QuoteFile[]>;
  onClose: () => void;
};

const rand = (cents: number) => `R${(cents / 100).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const input =
  'w-full rounded-full border border-[#211527]/20 bg-white px-4 py-2.5 text-sm text-[#211527] outline-none transition focus:border-[#211527] focus:ring-2 focus:ring-[#f2ceff]';
const caption = 'mb-1 block text-xs text-[#6b5a73]';

/** Sends a finished design, with sizes and quantities, straight to the admin Requests page. */
const QuoteDialog: React.FC<Props> = ({ garment, garmentId, sides: printSides, colour, sizes, design, designLink, getFiles, onClose }) => {
  const { user } = useAuth();
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(() => `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim());
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [reference, setReference] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  // The dialog scrolls, so bring a problem into view instead of leaving it below the button
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [error]);

  const chosen = sizes.map((size) => ({ size, qty: Math.floor(Number(quantities[size]) || 0) })).filter((x) => x.qty > 0);
  const total = chosen.reduce((sum, x) => sum + x.qty, 0);

  // Instant price from the server as the quantities change (the server always recalculates when the request is sent)
  const [estimate, setEstimate] = useState<QuoteEstimate | null>(null);
  const qtyKey = JSON.stringify(chosen);
  useEffect(() => {
    if (total === 0) { setEstimate(null); return; }
    let live = true;
    const t = setTimeout(() => {
      estimateQuote(garmentId, printSides, Object.fromEntries(chosen.map((x) => [x.size, x.qty]))).then((r) => live && setEstimate(r)).catch(() => live && setEstimate(null));
    }, 250);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qtyKey, garmentId, printSides.join(',')]);

  // Errors show inside the dialog: toasts would be hidden behind it
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (total === 0) {
      setError('Enter how many you need in at least one size.');
      return;
    }
    setError('');
    setSending(true);
    try {
      const form = new FormData();
      form.append('name', name.trim());
      form.append('email', email.trim());
      if (phone.trim()) form.append('phone', phone.trim());
      form.append('garment', garmentId);
      form.append('colour', colour);
      form.append('sides', printSides.join(','));
      form.append('quantities', JSON.stringify(Object.fromEntries(chosen.map((x) => [x.size, x.qty]))));
      form.append(
        'summary',
        [
          'Design Studio request',
          `Garment: ${garment}, colour ${colour}`,
          `Quantities: ${chosen.map((x) => `${x.size} × ${x.qty}`).join(', ')} (total ${total})`,
          design,
          notes.trim() ? `Notes: ${notes.trim()}` : null,
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 4000),
      );
      if (designLink.length <= 3000) form.append('designLink', designLink);
      for (const f of await getFiles()) form.append(f.field, f.blob, f.name);
      const res = await skip.post<{ reference?: string; estimateCents?: number | null }>('/design-requests', form);
      setReference(res?.reference ?? '');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your request. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="quote-title"
      onClose={onClose}
      className="m-auto max-h-[90vh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-[1.75rem] bg-white p-5 text-[#211527] backdrop:bg-black/60 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="quote-title" className="text-2xl font-black tracking-[-0.03em]">
          {sent ? 'Request sent' : 'Request a quote'}
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#211527]/20 transition hover:bg-[#f3eff5]"
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      {sent ? (
        <div role="status">
          <p className="mt-4 flex items-start gap-2 text-sm">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#12603a]" aria-hidden />
            We have your design, logos and quantities.
          </p>
          {reference && (
            <p className="mt-4 rounded-2xl bg-[#f3eff5] px-4 py-3 text-center">
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#513a5c]">Your reference</span>
              <span className="mt-1 block text-2xl font-black tracking-[0.08em]">{reference}</span>
            </p>
          )}
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-[#513a5c]">
            <li>We review your design and quantities.</li>
            <li>We email {email.trim()} with a quote, usually within 1 to 2 business days.</li>
            <li>Once you approve, we start production.</li>
          </ol>
          {user && (
            <p className="mt-3 text-sm">
              <Link to="/profile#design-requests" className="font-semibold underline underline-offset-2">
                Track this request in your profile
              </Link>
            </p>
          )}
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="mt-5 w-full rounded-full bg-[#211527] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#33203f]"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={send} className="mt-1 space-y-4">
          <p className="text-sm text-[#6b5a73]">
            {garment}, {colour}. Your design and logos are sent with this request.
          </p>

          <fieldset className="m-0 border-0 p-0">
            <legend className="text-xs font-semibold uppercase tracking-wide text-[#513a5c]">How many of each size?</legend>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {sizes.map((size) => (
                <label key={size} className="text-center">
                  <span className={caption}>{size}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10000}
                    step={1}
                    value={quantities[size] ?? ''}
                    onChange={(e) => setQuantities((q) => ({ ...q, [size]: e.target.value }))}
                    placeholder="0"
                    className={`${input} px-2 text-center`}
                  />
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold" aria-live="polite">
              Total: {total}
            </p>
            {estimate && (
              <div className="mt-3 rounded-2xl bg-[#f3eff5] px-4 py-3" aria-live="polite">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#513a5c]">Estimated price</span>
                  <span className="text-xl font-black">{rand(estimate.estimateCents)}</span>
                </p>
                <p className="mt-1 text-xs text-[#6b5a73]">
                  {rand(estimate.unitCents)} each{estimate.percentOff > 0 ? ` after ${estimate.percentOff}% bulk saving (you save ${rand(estimate.savingCents)})` : ''}.
                  {estimate.nextTier ? ` Add ${estimate.nextTier.addMore} more to save ${estimate.nextTier.percentOff}%.` : ''}
                </p>
                <p className="mt-1 text-[11px] text-[#6b5a73]">Estimate only. We confirm the final quote by email before anything is printed.</p>
              </div>
            )}
          </fieldset>

          <label className="block">
            <span className={caption}>Name</span>
            <input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={caption}>Email</span>
              <input required type="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
            </label>
            <label className="block">
              <span className={caption}>Phone (optional)</span>
              <input type="tel" maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
            </label>
          </div>
          <label className="block">
            <span className={caption}>Notes (date needed, other sizes, anything else)</span>
            <textarea
              rows={3}
              maxLength={800}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`${input} rounded-[1.25rem]`}
            />
          </label>

          {error && (
            <p ref={errorRef} role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-full bg-[#211527] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#33203f] disabled:opacity-50"
          >
            {sending ? 'Sending…' : 'Send request'}
          </button>
        </form>
      )}
    </dialog>
  );
};

export default QuoteDialog;

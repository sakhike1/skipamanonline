import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { myTier, type TierInfo } from '../../services/shopApi';

const rand = (cents: number) => `R${Math.round(cents / 100).toLocaleString('en-ZA')}`;
const TONE: Record<string, string> = {
  Bronze: 'from-[#8a5a3c] to-[#c58a5e]', Silver: 'from-[#6b7280] to-[#c3c8d0]', Gold: 'from-[#9a7412] to-[#f0c84b]', Platinum: 'from-[#211527] to-[#7a5c8a]',
};

export default function LoyaltyCard() {
  const [t, setT] = useState<TierInfo | null>(null);
  useEffect(() => { myTier().then(setT).catch(() => undefined); }, []);
  if (!t) return null;
  const pct = t.next ? Math.min(100, Math.round((t.spentCents / (t.spentCents + t.next.needCents)) * 100)) : 100;
  return (
    <section className="mt-6 flex flex-col gap-4 rounded-3xl border border-[#211527]/10 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
      <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white ${TONE[t.tier] ?? TONE.Bronze}`}>
        <Award className="h-8 w-8" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#211527]/50">Your level</p>
        <h2 className="text-xl font-bold text-[#211527]">{t.tier} member</h2>
        <p className="mt-1 text-sm text-[#211527]/70">Free delivery on orders over {rand(t.freeShippingOverCents)}.</p>
        {t.next && (
          <>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3eff5]"><div className="h-full rounded-full bg-[#513a5c]" style={{ width: `${pct}%` }} /></div>
            <p className="mt-1 text-xs text-[#211527]/60">
              Spend {rand(t.next.needCents)} more (on delivered orders) to reach {t.next.name} and get free delivery over {rand(t.next.freeShippingOverCents)}.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Gift, Share2, Trophy } from 'lucide-react';
import { myReferral, referralLeaderboard, type Leaderboard, type MyReferral } from '../../services/shopApi';
import { shareLink } from '../../lib/referral';

const rand = (cents: number) => `R${(cents / 100).toFixed(0)}`;
const daysLeft = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));

export default function ReferralCard() {
  const [ref, setRef] = useState<MyReferral | null>(null);
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    myReferral().then(setRef).catch(() => setFailed(true));
    referralLeaderboard().then(setBoard).catch(() => undefined);
  }, []);

  if (failed) return null; // the rest of the profile still works without it
  const link = ref ? shareLink(ref.code) : '';
  const text = ref ? `Get ${rand(ref.friendDiscountCents)} off your first Skipaman order with my link: ${link}` : '';

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Skipaman', text, url: link }); return; } catch { /* cancelled */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className="mt-6 overflow-hidden rounded-3xl border border-[#211527]/10 bg-white shadow-sm"
    >
      <div className="bg-gradient-to-br from-[#211527] to-[#513a5c] p-6 text-white sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#f2ceff]"><Gift className="h-5 w-5" aria-hidden /> Refer a friend</p>
        <h2 className="mt-2 text-2xl font-bold">Win an {board?.prize ?? 'Apple Watch'}</h2>
        <p className="mt-2 max-w-xl text-sm text-white/80">
          Share your link. A friend who signs up gets {ref ? rand(ref.friendDiscountCents) : 'R50'} off their first order of {ref ? rand(ref.friendMinOrderCents) : 'R400'} or more.
          When their order is delivered you earn {ref?.rewardPercent ?? 10}% of what they spent as store credit (up to {ref ? rand(ref.yourRewardCents) : 'R150'}, about a free item)
          and you move up this month's {board?.prize ?? 'Apple Watch'} race.
        </p>
      </div>

      <div className="space-y-6 p-6 sm:p-8">
        {!ref ? <div className="h-16 animate-pulse rounded-2xl bg-[#f3eff5]" /> : (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#211527]/50">Your code</p>
              <p className="mt-1 text-2xl font-bold tracking-wider text-[#211527]">{ref.code}</p>
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#f3eff5] p-2 pl-4">
                <span className="min-w-0 flex-1 truncate text-sm text-[#211527]/80">{link}</span>
                <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-[#211527] shadow-sm hover:bg-[#f2ceff]/60">
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? 'Copied' : 'Copy'}
                </button>
                <button onClick={share} className="inline-flex items-center gap-1.5 rounded-xl bg-[#211527] px-3 py-2 text-sm font-semibold text-white hover:bg-[#513a5c]">
                  <Share2 className="h-4 w-4" aria-hidden /> Share
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-[#f3eff5] p-4"><p className="text-2xl font-bold text-[#211527]">{ref.friendsWhoPaid}</p><p className="text-xs text-[#211527]/60">Friends delivered{ref.friendsOnTheWay ? ` · ${ref.friendsOnTheWay} on the way` : ''}</p></div>
              <div className="rounded-2xl bg-[#f3eff5] p-4"><p className="text-2xl font-bold text-[#211527]">{rand(ref.creditCents)}</p><p className="text-xs text-[#211527]/60">Credit (covers up to {ref.creditMaxPercent}% of an order)</p></div>
            </div>
          </>
        )}

        {board && (
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#211527]"><Trophy className="h-4 w-4 text-[#513a5c]" aria-hidden /> This month's race · {daysLeft(board.endsAt)} days left</p>
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-[#f3eff5]">
                <div className="h-full rounded-full bg-[#513a5c] transition-all" style={{ width: `${Math.round((board.unlock.soFarCents / board.unlock.goalCents) * 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-[#211527]/60">
                {board.unlock.unlocked ? `The ${board.prize} is unlocked!` : `${rand(board.unlock.soFarCents)} of ${rand(board.unlock.goalCents)} in friends' orders unlocks the ${board.prize}. Every friend you bring helps.`}
              </p>
            </div>
            {board.top.length === 0 ? (
              <p className="mt-2 text-sm text-[#211527]/60">Nobody has a purchase yet. Be the first on the board.</p>
            ) : (
              <ol className="mt-3 divide-y divide-[#211527]/5 rounded-2xl border border-[#211527]/10">
                {board.top.map((r) => (
                  <li key={r.rank} className={`flex items-center justify-between px-4 py-2.5 text-sm ${r.you ? 'bg-[#f2ceff]/40 font-semibold' : ''}`}>
                    <span>{r.rank}. {r.you ? 'You' : r.name}</span><span>{r.friends} {r.friends === 1 ? 'friend' : 'friends'}</span>
                  </li>
                ))}
              </ol>
            )}
            {board.you.rank === null && board.top.length > 0 && <p className="mt-2 text-xs text-[#211527]/60">You are not on the board yet. One friend's purchase puts you in.</p>}
            {board.lastWinner && <p className="mt-2 text-xs text-[#211527]/60">Last month's winner: {board.lastWinner.name} ({board.lastWinner.friends} friends)</p>}
          </div>
        )}
      </div>
    </motion.section>
  );
}

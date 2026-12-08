import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MessageCircle,
  X,
  Send,
  Package,
  ChevronLeft,
  Headphones,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import {
  buildSupportWhatsAppMessage,
  formatWhatsAppDisplay,
  openWhatsAppSupport,
} from '../../lib/whatsapp';
import { detectSupportIntent, intentCategory, intentReply } from '../../lib/supportChatIntents';
import { createSupportTicket } from '../../services/supportTickets';
import {
  fetchUserOrdersForChat,
  formatOrderStatusMessage,
  lookupOrderByReference,
  lookupOrderForSignedInUser,
  type UserOrderSummary,
} from '../../services/orderLookup';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: number;
};

type PanelView = 'chat' | 'track' | 'whatsapp';

const CHAT_LINES = [
  { text: 'Chat to us', wave: true },
  { text: 'Questions? Ask away', wave: false },
  { text: 'Say hi', wave: true },
];

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Welcome to Skipaman Support. Ask about orders, shipping, or products. We usually reply within a few hours on WhatsApp.',
  at: Date.now(),
};

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(at: number): string {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(at));
}

function useFooterNearViewport(): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = document.getElementById('footer');
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { root: null, rootMargin: '0px', threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return near;
}

const launcherBottom = (footerNear: boolean, open: boolean) => {
  if (open) return footerNear ? 'bottom-[7.5rem]' : 'bottom-24';
  return footerNear ? 'bottom-[5.5rem]' : 'bottom-5';
};

const SupportChatWidget: React.FC = () => {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const footerNear = useFooterNearViewport();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PanelView>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [draft, setDraft] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [userOrders, setUserOrders] = useState<UserOrderSummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [lastTicket, setLastTicket] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const [labelRound, setLabelRound] = useState(0);
  // The hint (bubbles, sparkles, label, card shake) plays three times in total, then never again on this browser
  const [hintDone, setHintDone] = useState(() => {
    try {
      return localStorage.getItem('skipaman_chat_hint') === 'done';
    } catch {
      return false;
    }
  });
  const markHintDone = useCallback(() => {
    setHintDone(true);
    try {
      localStorage.setItem('skipaman_chat_hint', 'done');
    } catch {
      /* private mode: it may play again next visit, which is fine */
    }
  }, []);

  const isHomePage = location.pathname === '/';
  const isAdminRoute = location.pathname.startsWith('/admin');

  const appendAssistant = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: newId(), role: 'assistant', text, at: Date.now() }]);
  }, []);

  const appendUser = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: newId(), role: 'user', text, at: Date.now() }]);
  }, []);

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, view, busy]);

  useEffect(() => {
    if (!open || !isAuthenticated || !user?.id) {
      setUserOrders([]);
      return;
    }
    void fetchUserOrdersForChat()
      .then(setUserOrders)
      .catch(() => setUserOrders([]));
  }, [open, isAuthenticated, user?.id]);

  useEffect(() => {
    if (isAuthenticated && user?.email) setTrackEmail(user.email);
  }, [isAuthenticated, user?.email]);

  useEffect(() => {
    if (open) markHintDone();
  }, [open, markHintDone]);

  // When the last bubble bursts, the card nearest the button gives a quick shake (same 9s rhythm as the bubbles)
  useEffect(() => {
    if (open || hintDone || isAdminRoute || !isHomePage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const shakeNearestCard = () => {
      const fab = fabRef.current;
      if (!fab) return;
      const f = fab.getBoundingClientRect();
      const cx = f.left + f.width / 2;
      const cy = f.top + f.height / 2;
      let best: HTMLElement | null = null;
      let bestDist = Infinity;
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[class*="rounded-[1.75rem]"], [class*="rounded-[2rem]"]'))) {
        if (fab.contains(el) || el.closest('[role="dialog"], aside, header, nav')) continue;
        const r = el.getBoundingClientRect();
        if (r.height < 120 || r.height > 720 || r.width < 160) continue;
        const mx = r.left + r.width / 2;
        const my = r.top + r.height / 2;
        if (mx < 0 || mx > window.innerWidth || my < 0 || my > window.innerHeight) continue;
        const d = Math.hypot(mx - cx, my - cy);
        if (d < bestDist) {
          bestDist = d;
          best = el;
        }
      }
      // translate / rotate are separate from transform, so hover and entrance animations on the card are untouched
      if (best && bestDist < 700) {
        best.animate(
          [
            { translate: '0 0', rotate: '0deg' },
            { translate: '-4px 0', rotate: '-0.6deg', offset: 0.15 },
            { translate: '4px 0', rotate: '0.6deg', offset: 0.3 },
            { translate: '-3px 0', rotate: '-0.4deg', offset: 0.45 },
            { translate: '3px 0', rotate: '0.4deg', offset: 0.6 },
            { translate: '-1px 0', rotate: '0deg', offset: 0.8 },
            { translate: '0 0', rotate: '0deg' },
          ],
          { duration: 600, easing: 'ease-in-out' },
        );
      }
    };

    // Last bubble starts at 2s and bursts at about 36% of its 9s cycle
    let interval: number | undefined;
    let shakes = 0;
    const first = window.setTimeout(() => {
      shakeNearestCard();
      shakes = 1;
      interval = window.setInterval(() => {
        if (shakes >= 3) {
          window.clearInterval(interval);
          return;
        }
        shakes += 1;
        shakeNearestCard();
      }, 9000);
    }, 5300);
    return () => {
      window.clearTimeout(first);
      if (interval) window.clearInterval(interval);
    };
  }, [open, hintDone, isAdminRoute, isHomePage]);

  if (isAdminRoute || !isHomePage) return null;

  const fabPos = launcherBottom(footerNear, open);
  const panelPos = footerNear ? 'bottom-[7.5rem] sm:bottom-[8rem]' : 'bottom-24 sm:bottom-28';

  const whatsAppPreview = buildSupportWhatsAppMessage({
    userName: isAuthenticated ? undefined : guestName.trim() || undefined,
    userEmail: isAuthenticated ? user?.email : guestEmail.trim() || undefined,
    ticketNumber: lastTicket ?? undefined,
    orderRef: orderRef.trim() || undefined,
    lastQuestion: [...messages].reverse().find((m) => m.role === 'user')?.text,
    pagePath: location.pathname,
  });

  const goToWhatsApp = () => {
    openWhatsAppSupport({
      userName: isAuthenticated ? undefined : guestName.trim() || undefined,
      userEmail: isAuthenticated ? user?.email : guestEmail.trim() || undefined,
      ticketNumber: lastTicket ?? undefined,
      orderRef: orderRef.trim() || undefined,
      lastQuestion: [...messages].reverse().find((m) => m.role === 'user')?.text,
      pagePath: location.pathname,
    });
    setOpen(false);
  };

  const submitMessage = async () => {
    const text = draft.trim();
    if (!text || busy) return;

    appendUser(text);
    setDraft('');
    setBusy(true);

    await new Promise((r) => setTimeout(r, 450));

    const intent = detectSupportIntent(text);

    if (intent === 'track_order') {
      appendAssistant(intentReply('track_order'));
      setView('track');
      setBusy(false);
      return;
    }

    appendAssistant(intentReply(intent));

    {
      try {
        const subject =
          intent === 'general' ? text.slice(0, 80) : `[Chat] ${intent.replace(/_/g, ' ')}`;
        const body = [
          text,
          guestEmail ? `Contact email: ${guestEmail}` : null,
          orderRef ? `Order ref: ${orderRef}` : null,
          `Page: ${location.pathname}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const { ticket_number } = await createSupportTicket({
          guestName: !isAuthenticated ? guestName.trim() || undefined : undefined,
          guestEmail: !isAuthenticated ? guestEmail.trim() || undefined : user?.email,
          subject,
          body,
          category: intentCategory(intent),
          orderRef: isAuthenticated ? orderRef.trim() || undefined : undefined,
        });

        setLastTicket(ticket_number);
        appendAssistant(
          `Saved as ticket ${ticket_number}. Our team will follow up. For a faster reply, continue on WhatsApp. Tap “WhatsApp support” below.`,
        );
      } catch {
        appendAssistant('Couldn’t save your message right now. Use WhatsApp support below and we’ll help you directly.');
      }
    }

    setBusy(false);
  };

  const runTrackLookup = async (ref: string, email: string) => {
    setBusy(true);
    appendUser(`Track order ${ref}`);
    await new Promise((r) => setTimeout(r, 400));
    try {
      const result =
        isAuthenticated && user?.id
          ? await lookupOrderForSignedInUser(ref).then(async (r) => (r.found ? r : lookupOrderByReference(ref, email)))
          : await lookupOrderByReference(ref, email);
      appendAssistant(formatOrderStatusMessage(result));
      if (result.found && result.orderNumber) setOrderRef(result.orderNumber);
    } catch {
      appendAssistant('Something went wrong. Try again or contact us on WhatsApp.');
    } finally {
      setBusy(false);
      setView('chat');
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ref = orderRef.trim();
    const email = (isAuthenticated ? user?.email : trackEmail).trim();
    if (!ref || !email) {
      appendAssistant('Enter your order reference (SKP-…) and checkout email.');
      return;
    }
    void runTrackLookup(ref, email);
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={`fixed left-4 z-[70] flex h-[min(520px,calc(100vh-8rem))] w-[min(100vw-2rem,400px)] flex-col overflow-hidden rounded-2xl border border-neutral-800/90 bg-neutral-950 shadow-2xl shadow-black/60 sm:left-6 ${panelPos}`}
            role="dialog"
            aria-label="Skipaman support chat"
          >
            <header className="shrink-0 border-b border-neutral-800 bg-gradient-to-br from-neutral-900 via-black to-neutral-950 px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {view !== 'chat' ? (
                    <button
                      type="button"
                      onClick={() => setView('chat')}
                      className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
                      aria-label="Back to chat"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                  ) : (
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neutral-700 to-black text-sm font-bold text-white ring-2 ring-emerald-500/40"
                      aria-hidden
                    >
                      S
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">Skipaman Support</p>
                    <p className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
                      Online · replies on WhatsApp
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setView('chat');
                  }}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
                  aria-label="Close chat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            {view === 'whatsapp' ? (
              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
                <p className="text-sm text-neutral-300">
                  Continue this conversation on <strong className="text-white">WhatsApp</strong> with our support
                  team at <span className="text-emerald-400">{formatWhatsAppDisplay()}</span>.
                </p>
                <p className="text-xs text-neutral-500 rounded-lg bg-neutral-900/80 border border-neutral-800 p-3">
                  You’ll send a message <em>to Skipaman</em>, not to yourself. If you’re testing on the store phone,
                  WhatsApp may show your own number. That’s normal for owners only.
                </p>
                <pre className="max-h-40 overflow-y-auto rounded-xl bg-black/60 border border-neutral-800 p-3 text-[11px] text-neutral-400 whitespace-pre-wrap font-sans">
                  {whatsAppPreview}
                </pre>
                <button
                  type="button"
                  onClick={goToWhatsApp}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-semibold text-white hover:bg-[#20bd5a]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                  Open WhatsApp
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => setView('chat')}
                  className="text-xs text-neutral-500 hover:text-neutral-300"
                >
                  ← Back to chat
                </button>
              </div>
            ) : view === 'track' ? (
              <form onSubmit={handleTrackSubmit} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
                <p className="text-xs text-neutral-400">
                  Order reference from your confirmation + email used at checkout.
                </p>
                <input
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  placeholder="Order ref e.g. SKP-…"
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-white"
                  required
                />
                <input
                  type="email"
                  value={isAuthenticated ? user?.email ?? '' : trackEmail}
                  onChange={(e) => setTrackEmail(e.target.value)}
                  readOnly={isAuthenticated}
                  placeholder="Email used at checkout"
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-white disabled:opacity-70"
                  required
                />
                {isAuthenticated && userOrders.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      Recent orders
                    </p>
                    {userOrders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setOrderRef(o.orderNumber);
                          if (user?.email) void runTrackLookup(o.orderNumber, user.email);
                        }}
                        className="w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2.5 text-left text-xs hover:border-neutral-600"
                      >
                        <span className="font-mono font-semibold text-white">{o.orderNumber}</span>
                        <span className="ml-2 text-neutral-500 capitalize">{o.status.replace(/_/g, ' ')}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-auto rounded-xl bg-white py-2.5 text-sm font-semibold text-black hover:bg-neutral-200 disabled:opacity-50"
                >
                  {busy ? 'Checking…' : 'Check order status'}
                </button>
              </form>
            ) : (
              <>
                <div
                  ref={scrollRef}
                  className="flex flex-1 flex-col gap-3 overflow-y-auto bg-neutral-950/80 px-4 py-4"
                >
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      {m.role === 'assistant' ? (
                        <div
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neutral-600 to-black text-[10px] font-bold text-white"
                          aria-hidden
                        >
                          S
                        </div>
                      ) : null}
                      <div className={`max-w-[82%] ${m.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                            m.role === 'user'
                              ? 'rounded-br-md bg-white text-black'
                              : 'rounded-bl-md border border-neutral-800 bg-neutral-900 text-neutral-100'
                          }`}
                        >
                          {m.text}
                        </div>
                        <span className="mt-1 px-1 text-[10px] text-neutral-600">{formatTime(m.at)}</span>
                      </div>
                    </div>
                  ))}
                  {busy ? (
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-500 [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-500 [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-500 [animation-delay:300ms]" />
                      </span>
                      Support is typing…
                    </div>
                  ) : null}
                </div>

                <div className="shrink-0 border-t border-neutral-800 bg-black/40 px-3 py-2">
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    <button
                      type="button"
                      onClick={() => setView('track')}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-[11px] font-medium text-neutral-200 hover:border-neutral-500"
                    >
                      <Package className="h-3 w-3" aria-hidden />
                      Track order
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('whatsapp')}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#25D366]/30 bg-[#25D366]/10 px-3 py-1.5 text-[11px] font-medium text-[#5fe08a] hover:bg-[#25D366]/20"
                    >
                      <MessageCircle className="h-3 w-3" aria-hidden />
                      WhatsApp
                    </button>
                    <Link
                      to="/support"
                      onClick={() => setOpen(false)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-neutral-700 px-3 py-1.5 text-[11px] font-medium text-neutral-300"
                    >
                      <Headphones className="h-3 w-3" aria-hidden />
                      Full support
                    </Link>
                  </div>
                </div>

                {!isAuthenticated ? (
                  <div className="shrink-0 grid grid-cols-2 gap-2 border-t border-neutral-800/80 px-3 py-2">
                    <input
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      type="email"
                      placeholder="Email (for replies)"
                      className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-xs text-white"
                    />
                    <input
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Name"
                      className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-xs text-white"
                    />
                  </div>
                ) : null}

                <div className="shrink-0 flex gap-2 border-t border-neutral-800 p-3">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void submitMessage();
                      }
                    }}
                    placeholder="Message Skipaman Support…"
                    className="min-w-0 flex-1 rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!draft.trim() || busy}
                    onClick={() => void submitMessage()}
                    className="shrink-0 rounded-xl bg-white p-2.5 text-black hover:bg-neutral-200 disabled:opacity-35"
                    aria-label="Send"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        ref={fabRef}
        type="button"
        layout
        onClick={() => setOpen((v) => !v)}
        className={`support-chat-fab fixed left-4 z-[70] flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-neutral-900 via-black to-neutral-950 px-4 py-3.5 text-sm font-semibold text-white ring-1 ring-white/10 transition-[bottom] duration-300 hover:ring-white/20 sm:left-6 ${fabPos} ${
          open ? 'pr-4 pl-4' : 'pr-5 pl-4'
        }`}
        aria-expanded={open}
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        {/* A few soft bubbles drift up now and then to hint that chat is here. Off while the chat is open. */}
        {!open && !hintDone && (
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-full h-24">
            <style>{`
              @keyframes chat-bubble-rise {
                0%   { transform: translateY(0) scale(0.4); opacity: 0; box-shadow: 0 0 0 1px rgba(33,21,39,0.3); }
                8%   { opacity: 0.95; }
                30%  { transform: translateY(-56px) scale(2.3); opacity: 0.9; box-shadow: 0 0 0 1px rgba(33,21,39,0.25); }
                36%  { transform: translateY(-66px) scale(2.9); opacity: 0; box-shadow: 0 0 0 9px rgba(242,206,255,0); }
                100% { transform: translateY(-66px) scale(2.9); opacity: 0; box-shadow: 0 0 0 9px rgba(242,206,255,0); }
              }
              @keyframes chat-bubble-spin { to { transform: rotate(360deg); } }
              @keyframes chat-bubble-dot { 0%, 60%, 100% { transform: translateY(0); opacity: 0.45; } 30% { transform: translateY(-2px); opacity: 1; } }
              @keyframes chat-spark {
                0%, 35% { transform: translate(0, 0) scale(0); opacity: 0; }
                37%     { transform: translate(0, 0) scale(1); opacity: 1; }
                48%     { transform: translate(var(--dx), var(--dy)) scale(0.3); opacity: 0; }
                100%    { transform: translate(var(--dx), var(--dy)) scale(0.3); opacity: 0; }
              }
              .chat-spark { animation: chat-spark 9s ease-out 3; opacity: 0; }
              @keyframes chat-label {
                0%, 70% { opacity: 0; transform: translateY(8px) scale(0.7); }
                76%     { opacity: 1; transform: translateY(-3px) scale(1.06); }
                80%     { opacity: 1; transform: translateY(0) scale(1); }
                92%     { opacity: 1; transform: translateY(0) scale(1); }
                98%, 100% { opacity: 0; transform: translateY(-4px) scale(0.96); }
              }
              @keyframes chat-wave {
                0%, 77% { transform: rotate(0deg); }
                80% { transform: rotate(18deg); }
                83% { transform: rotate(-8deg); }
                86% { transform: rotate(16deg); }
                89% { transform: rotate(-4deg); }
                92%, 100% { transform: rotate(0deg); }
              }
              .chat-label { animation: chat-label 9s ease-out 3; opacity: 0; transform-origin: 24px 100%; }
              .chat-wave { display: inline-block; transform-origin: 70% 75%; animation: chat-wave 9s ease-in-out infinite; }
              .chat-bubble { animation: chat-bubble-rise 9s ease-out 3; opacity: 0; }
              .chat-bubble-sheen { animation: chat-bubble-spin 4s linear infinite; }
              .chat-bubble-dot { animation: chat-bubble-dot 1.2s ease-in-out infinite; }
              @media (prefers-reduced-motion: reduce) {
                .chat-bubble, .chat-bubble-sheen, .chat-bubble-dot, .chat-spark, .chat-label, .chat-wave { animation: none; }
              }
            `}</style>
            {[
              { left: '14%', size: 'h-5 w-5', delay: '1s', dots: false, from: 0 },
              { left: '40%', size: 'h-6 w-6', delay: '1.5s', dots: true, from: 120 },
              { left: '68%', size: 'h-4 w-4', delay: '2s', dots: false, from: 240 },
            ].map((b) => (
              <span
                key={b.left}
                className={`chat-bubble absolute bottom-0 ${b.size} overflow-hidden rounded-full`}
                style={{ left: b.left, animationDelay: b.delay }}
              >
                {/* slowly turning swirl of the login pastels */}
                <span
                  className="chat-bubble-sheen absolute inset-[-60%]"
                  style={{ backgroundImage: `conic-gradient(from ${b.from}deg, #ffd4c4, #fad0e1, #f2ceff, #cfdcff, #fad0e1, #ffd4c4)` }}
                />
                {/* glass: highlight plus a soft inner rim */}
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    backgroundImage: 'radial-gradient(circle at 30% 26%, rgba(255,255,255,0.95), rgba(255,255,255,0) 42%)',
                    boxShadow: 'inset 0 0 5px rgba(255,255,255,0.85), inset 0 -3px 6px rgba(143,176,255,0.55)',
                  }}
                />
                {b.dots && (
                  <span className="absolute inset-0 flex items-center justify-center gap-[2px]">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="chat-bubble-dot h-[3px] w-[3px] rounded-full bg-[#211527]"
                        style={{ animationDelay: `${i * 0.18}s` }}
                      />
                    ))}
                  </span>
                )}
              </span>
            ))}
            {/* tiny sparkles thrown out where each bubble bursts (same timing as the bubble) */}
            {[
              { left: '14%', half: 10, delay: 1 },
              { left: '40%', half: 12, delay: 1.5 },
              { left: '68%', half: 8, delay: 2 },
            ].map((b) => (
              <span
                key={b.left}
                className="absolute h-0 w-0"
                style={{ left: `calc(${b.left} + ${b.half}px)`, bottom: `${66 + b.half}px` }}
              >
                {['#f2ceff', '#ffd4c4', '#cfdcff', '#fad0e1', '#f2ceff', '#ffd4c4'].map((c, i) => {
                  const angle = (i * 60 + 20) * (Math.PI / 180);
                  const dist = i % 2 ? 22 : 16;
                  return (
                    <span
                      key={i}
                      className="chat-spark absolute -left-[2px] -top-[2px] h-1 w-1 rounded-full"
                      style={
                        {
                          backgroundColor: c,
                          boxShadow: '0 0 0 1px rgba(33,21,39,0.22)',
                          animationDelay: `${b.delay}s`,
                          '--dx': `${(Math.cos(angle) * dist).toFixed(1)}px`,
                          '--dy': `${(Math.sin(angle) * dist).toFixed(1)}px`,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </span>
            ))}
          </span>
        )}
        {/* A little speech bubble above the button that says what the bubbles mean. A new line each round, three rounds only. */}
        {!open && !hintDone && (
          <span
            aria-hidden
            onAnimationIteration={(e) => {
              if (e.animationName === 'chat-label') setLabelRound((r) => r + 1);
            }}
            onAnimationEnd={(e) => {
              if (e.animationName === 'chat-label') markHintDone();
            }}
            className="chat-label pointer-events-none absolute bottom-full left-0 mb-3 whitespace-nowrap rounded-2xl border border-[#211527]/10 bg-white px-4 py-2.5 text-sm font-semibold text-[#211527] shadow-[0_14px_34px_-14px_rgba(33,21,39,0.5)]"
          >
            {CHAT_LINES[labelRound % CHAT_LINES.length].text}
            {CHAT_LINES[labelRound % CHAT_LINES.length].wave && (
              <span className="chat-wave ml-1.5" role="presentation">
                👋
              </span>
            )}
            <span className="absolute -bottom-1.5 left-6 h-3 w-3 rotate-45 border-b border-r border-[#211527]/10 bg-white" />
          </span>
        )}
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="close"
              initial={{ opacity: 0, rotate: -90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <X className="h-5 w-5" />
              <span className="hidden sm:inline">Close</span>
            </motion.span>
          ) : (
            <motion.span
              key="open"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <MessageCircle className="h-5 w-5 text-white/90" />
              <span className="hidden sm:inline">Chat</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
};

export default SupportChatWidget;

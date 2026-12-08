import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

/**
 * One-time invitation to the Design Studio. Shown once per visitor (until `id` is bumped),
 * a few seconds after they arrive. A real modal: dimmed page, Esc / backdrop / close button all dismiss it.
 */
const POPUP = {
  /** Bump to show it again to people who already saw an older version. */
  id: 'design-studio-v1',
  showAfterMs: 5000,
  words: ['YOUR NAME', 'YOUR TEAM', 'YOUR SCHOOL', 'YOUR LOGO'],
  perks: ['Tees, hoodies and caps in 17 colours', 'Drag, resize and rotate your design', 'See the front and the back'],
} as const;

const STORAGE_KEY = 'skipaman_studio_popup';
const HIDDEN_PREFIXES = ['/admin', '/checkout', '/login', '/register', '/cart', '/design-studio'];
const SWATCHES = ['#17151b', '#d7263d', '#ffd21f', '#2b4fe0', '#22a06b', '#dcbcf7'];

const alreadySeen = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === POPUP.id;
  } catch {
    return false;
  }
};

const markSeen = () => {
  try {
    localStorage.setItem(STORAGE_KEY, POPUP.id);
  } catch {
    /* private mode: it may show again, which is fine */
  }
};

const DesignStudioPopup: React.FC = () => {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);
  const ctaRef = useRef<HTMLAnchorElement>(null);

  const blocked = HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (blocked || alreadySeen()) return;
    const t = window.setTimeout(() => {
      markSeen();
      setOpen(true);
    }, POPUP.showAfterMs);
    return () => window.clearTimeout(t);
  }, [blocked]);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    ctaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  // Cycle the sample text on the shirt
  useEffect(() => {
    if (!open || reduceMotion) return;
    const t = window.setInterval(() => setWordIndex((i) => (i + 1) % POPUP.words.length), 1800);
    return () => window.clearInterval(t);
  }, [open, reduceMotion]);

  return (
    <AnimatePresence>
      {open && !blocked && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#211527]/60 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-popup-heading"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="studio-pop relative grid max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-[2rem] bg-white text-[#211527] shadow-[0_40px_120px_-30px_rgba(33,21,39,0.7)] sm:grid-cols-[1.05fr_1fr]"
          >
            <style>{`
              .studio-pop-art {
                background-image: linear-gradient(115deg, #ffd4c4, #fad0e1, #f2ceff, #cfdcff, #ffd4c4);
                background-size: 300% 300%;
                animation: studio-pop-shift 12s ease-in-out infinite;
              }
              @keyframes studio-pop-shift { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
              @keyframes studio-pop-float { 0%,100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-8px) rotate(1.5deg); } }
              .studio-pop-tee { animation: studio-pop-float 6s ease-in-out infinite; }
              @media (prefers-reduced-motion: reduce) {
                .studio-pop-art, .studio-pop-tee { animation: none; }
              }
            `}</style>

            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-[#211527] shadow-sm transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211527]"
            >
              <X size={18} aria-hidden />
            </button>

            {/* Live-looking preview */}
            <div className="studio-pop-art relative flex min-h-[15rem] items-center justify-center overflow-hidden p-6 sm:min-h-[26rem]">
              <div className="studio-pop-tee relative w-[min(15rem,58%)] sm:w-[min(17rem,80%)]" style={{ aspectRatio: '0.751' }}>
                <img
                  src="/design/acdaaaf39b531ecceda57799d074b393.jpg"
                  alt=""
                  className="h-full w-full object-contain mix-blend-multiply"
                  draggable={false}
                />
                {/* Sits in the T-shirt's chest area */}
                <div className="absolute flex items-center justify-center" style={{ left: '30%', top: '23%', width: '40%', height: '34%' }}>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={POPUP.words[wordIndex]}
                      initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.95 }}
                      transition={{ duration: 0.3 }}
                      className="text-center text-[clamp(0.8rem,2.6vw,1.15rem)] font-black leading-none tracking-tight text-white"
                      style={{ fontFamily: "'Arial Black', Impact, sans-serif" }}
                    >
                      {POPUP.words[wordIndex]}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>

              <ul className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2" aria-hidden>
                {SWATCHES.map((c) => (
                  <li key={c} className="h-5 w-5 rounded-full ring-2 ring-white" style={{ backgroundColor: c }} />
                ))}
              </ul>
            </div>

            {/* Copy */}
            <div className="flex flex-col justify-center p-7 sm:p-9">
              <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#6b4a7a]">
                <span aria-hidden className="h-px w-8 bg-[#6b4a7a]" />
                New: Design studio
              </p>
              <h2
                id="studio-popup-heading"
                className="mt-4 text-[clamp(2.2rem,5vw,3.2rem)] font-black leading-[0.95] tracking-[-0.045em]"
              >
                Make it yours.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#513a5c]">
                Build your own tee, hoodie or cap right here. Add your name, team or school logo, then send it to us for a quote.
              </p>

              <ul className="mt-5 space-y-2">
                {POPUP.perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-2.5 text-sm text-[#211527]">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#211527] text-white">
                      <Check size={12} aria-hidden />
                    </span>
                    {perk}
                  </li>
                ))}
              </ul>

              <Link
                ref={ctaRef}
                to="/design-studio"
                onClick={close}
                className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#211527] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#33203f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#211527]"
              >
                Start designing
                <ArrowRight size={16} aria-hidden />
              </Link>
              <button
                type="button"
                onClick={close}
                className="mt-3 self-center text-xs font-semibold text-[#6b4a7a] underline underline-offset-2"
              >
                Maybe later
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DesignStudioPopup;

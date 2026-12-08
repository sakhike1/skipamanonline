import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Bell, Check, Info, Package, X, type LucideIcon } from 'lucide-react';

export type NoticeTone = 'success' | 'error' | 'warning' | 'info' | 'order' | 'message';

const TONES: Record<NoticeTone, { icon: LucideIcon; accent: string }> = {
  success: { icon: Check, accent: '#5ee6a8' },
  error: { icon: X, accent: '#ff7a8a' },
  warning: { icon: AlertTriangle, accent: '#ffcf5c' },
  info: { icon: Info, accent: '#9db8ff' },
  order: { icon: Package, accent: '#9db8ff' },
  message: { icon: Bell, accent: '#e3b8ff' },
};

type Props = {
  tone: NoticeTone;
  title: string;
  message: string;
  /** Small line under the message, e.g. the time. */
  meta?: string;
  action?: { to: string; label: string };
  /** Shows a countdown line when the card closes itself after this many milliseconds. */
  duration?: number;
  /** Omit for a notice that cannot be dismissed. */
  onClose?: () => void;
};

/** The one look shared by every notification on the site. */
const NoticeCard: React.FC<Props> = ({ tone, title, message, meta, action, duration, onClose }) => {
  const { icon: Icon, accent } = TONES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className="relative w-full overflow-hidden rounded-[1.25rem] bg-[#1b1220]/95 text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] ring-1 ring-white/15 backdrop-blur-xl"
    >
      <span aria-hidden className="pointer-events-none absolute -left-10 -top-10 h-28 w-28 rounded-full opacity-20 blur-2xl" style={{ backgroundColor: accent }} />
      <div className="relative flex items-start gap-3.5 p-4">
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ring-white/10"
          style={{ backgroundColor: `${accent}24`, color: accent }}
        >
          <Icon size={19} strokeWidth={2.5} />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>
            {title}
          </p>
          <p className="mt-1 break-words text-sm font-medium leading-snug text-white/95">{message}</p>
          {meta && <p className="mt-1.5 text-xs text-white/50">{meta}</p>}
          {action && (
            <Link to={action.to} className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-white underline-offset-4 hover:underline">
              {action.label}
              <ArrowRight size={13} aria-hidden />
            </Link>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X size={15} aria-hidden />
          </button>
        )}
      </div>
      {duration ? (
        <motion.span
          aria-hidden
          className="absolute bottom-0 left-0 h-[3px] w-full origin-left"
          style={{ backgroundColor: accent }}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: duration / 1000, ease: 'linear' }}
        />
      ) : null}
    </div>
  );
};

export default NoticeCard;

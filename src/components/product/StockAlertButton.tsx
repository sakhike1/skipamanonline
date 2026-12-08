import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { addStockAlert } from '../../services/shopApi';

/** "Tell me when it is back": one email when the size is restocked. Needs an account so we know where to write. */
export default function StockAlertButton({ productId, size }: { productId: string; size?: string | null }) {
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  if (!isAuthenticated) {
    return (
      <p className="mt-3 text-sm text-[#513a5c]">
        <Link to="/login" className="font-semibold underline underline-offset-2">Sign in</Link> to be emailed when {size ? `size ${size} is` : 'this is'} back.
      </p>
    );
  }
  if (state === 'done') {
    return <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#12603a]"><Check className="h-4 w-4" aria-hidden /> We will email you when {size ? `size ${size} is` : 'it is'} back.</p>;
  }
  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={state === 'busy'}
        onClick={async () => {
          setState('busy');
          try { await addStockAlert(productId, size ?? undefined); setState('done'); }
          catch (e) { setMessage(e instanceof Error ? e.message : 'Could not set the alert.'); setState('error'); }
        }}
        className="inline-flex items-center gap-2 rounded-full border border-[#211527]/20 bg-white px-4 py-2 text-sm font-semibold text-[#211527] transition hover:bg-[#f2ceff]/50 disabled:opacity-50"
      >
        <Bell className="h-4 w-4" aria-hidden /> Notify me when {size ? `size ${size} is` : 'it is'} back
      </button>
      {state === 'error' && <p role="alert" className="mt-1 text-xs text-red-700">{message}</p>}
    </div>
  );
}

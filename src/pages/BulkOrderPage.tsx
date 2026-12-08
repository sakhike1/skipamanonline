import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ShoppingBag } from 'lucide-react';
import { useProductData } from '../context/ProductDataContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../components/ui/ToastProvider';
import { skip } from '../lib/skipApi';
import type { Size } from '../types';

type Preview = {
  subtotalCents: number; bulkSavingCents: number; totalQty: number;
  lines: Array<{ variantId: string; size: string; quantity: number; unitCents: number; percentOff: number; nextBreak: { minQty: number; percentOff: number; addMore: number } | null }>;
};
const rand = (c: number) => `R${(c / 100).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const box = 'w-full rounded-full border border-[#211527]/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#211527] focus:ring-2 focus:ring-[#f2ceff]';

/** "M 10", "L,15" or "XL - 5" on separate lines */
function parseList(text: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.trim().match(/^([A-Za-z0-9-]+)\s*[,;:x×\t -]+\s*(\d{1,4})$/);
    if (m) out[m[1].toUpperCase()] = (out[m[1].toUpperCase()] ?? 0) + Number(m[2]);
  }
  return out;
}

export default function BulkOrderPage() {
  const { products } = useProductData();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const buyable = useMemo(() => products.filter((p) => p.variants?.length), [products]);
  const [productId, setProductId] = useState('');
  const product = buyable.find((p) => p.id === productId) ?? buyable[0];
  const colours = useMemo(() => [...new Set(product?.variants?.map((v) => v.color) ?? [])], [product]);
  const [colour, setColour] = useState('');
  const activeColour = colours.includes(colour) ? colour : colours[0] ?? '';
  const variants = useMemo(() => (product?.variants ?? []).filter((v) => v.color === activeColour), [product, activeColour]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [list, setList] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [problem, setProblem] = useState('');

  const items = variants.filter((v) => (qty[v.size] ?? 0) > 0).map((v) => ({ variantId: v.id, quantity: Math.min(qty[v.size], Math.max(v.stock, 0)) })).filter((i) => i.quantity > 0);

  const price = async (next: Record<string, number>) => {
    const rows = variants.filter((v) => (next[v.size] ?? 0) > 0).map((v) => ({ variantId: v.id, quantity: next[v.size] }));
    if (!rows.length) { setPreview(null); return; }
    try { setPreview(await skip.post<Preview>('/pricing/preview', { items: rows }, false)); setProblem(''); }
    catch (e) { setPreview(null); setProblem(e instanceof Error ? e.message : 'Could not price this list.'); }
  };
  const setSize = (size: string, n: number) => { const next = { ...qty, [size]: Math.max(0, Math.min(5000, n || 0)) }; setQty(next); void price(next); };
  const applyList = (text: string) => {
    setList(text);
    const parsed = parseList(text);
    const unknown = Object.keys(parsed).filter((s) => !variants.some((v) => v.size.toUpperCase() === s));
    const next: Record<string, number> = {};
    for (const v of variants) next[v.size] = parsed[v.size.toUpperCase()] ?? 0;
    setQty(next); void price(next);
    setProblem(unknown.length ? `Not available in ${activeColour}: ${unknown.join(', ')}` : '');
  };

  const addAll = () => {
    if (!product || !items.length) return;
    const colourObj = product.colors.find((c) => c.name === activeColour) ?? { name: activeColour, value: '#000000' };
    let short = 0;
    for (const v of variants) {
      const want = qty[v.size] ?? 0;
      if (want <= 0) continue;
      const n = Math.min(want, v.stock);
      if (n < want) short++;
      if (n > 0) addToCart(product.id, v.size as Size, colourObj, n);
    }
    showToast(short ? 'Added to cart. Some sizes were limited to what we have in stock.' : 'Added everything to your cart.', short ? 'info' : 'success');
  };

  return (
    <main className="min-h-screen bg-[#f3eff5] pb-24 pt-28">
      <div className="mx-auto max-w-3xl px-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#513a5c]"><ClipboardList className="h-4 w-4" aria-hidden /> Schools, clubs and businesses</p>
        <h1 className="mt-1 text-3xl font-black tracking-[-0.03em] text-[#211527] sm:text-4xl">Bulk and team orders</h1>
        <p className="mt-2 text-sm text-[#513a5c]">Pick a product, enter or paste your sizes, and watch the discount grow as the quantity does.</p>

        {!product ? <p className="mt-8 text-sm text-[#513a5c]">Loading products…</p> : (
          <div className="mt-6 space-y-5 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs text-[#6b5a73]">Product
                <select className={`${box} mt-1`} value={product.id} onChange={(e) => { setProductId(e.target.value); setQty({}); setPreview(null); setList(''); }}>
                  {buyable.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="block text-xs text-[#6b5a73]">Colour
                <select className={`${box} mt-1`} value={activeColour} onChange={(e) => { setColour(e.target.value); setQty({}); setPreview(null); setList(''); }}>
                  {colours.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>

            <fieldset>
              <legend className="text-xs font-semibold text-[#211527]">How many of each size</legend>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {variants.map((v) => (
                  <label key={v.id} className="block text-center text-xs text-[#6b5a73]">
                    {v.size}{v.stock <= 0 ? ' (sold out)' : ''}
                    <input type="number" min={0} max={Math.max(v.stock, 0)} inputMode="numeric" disabled={v.stock <= 0} value={qty[v.size] || ''} placeholder="0"
                      onChange={(e) => setSize(v.size, Math.floor(Number(e.target.value)))} className={`${box} mt-1 px-2 text-center`} />
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block text-xs text-[#6b5a73]">Or paste your list (one size per line, like "M 10")
              <textarea rows={4} value={list} onChange={(e) => applyList(e.target.value)} placeholder={'S 5\nM 10\nL 15'} className="mt-1 w-full rounded-2xl border border-[#211527]/20 px-4 py-3 text-sm outline-none focus:border-[#211527] focus:ring-2 focus:ring-[#f2ceff]" />
            </label>

            {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}

            {preview && (
              <div className="rounded-2xl bg-[#f3eff5] p-4" aria-live="polite">
                <p className="flex items-baseline justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-[#513a5c]">{preview.totalQty} items</span><span className="text-2xl font-black text-[#211527]">{rand(preview.subtotalCents)}</span></p>
                <p className="mt-1 text-xs text-[#6b5a73]">
                  {preview.lines[0]?.percentOff ? `${preview.lines[0].percentOff}% bulk discount applied, you save ${rand(preview.bulkSavingCents)}. ` : 'No bulk discount yet. '}
                  {preview.lines[0]?.nextBreak ? `Add ${preview.lines[0].nextBreak.addMore} more to save ${preview.lines[0].nextBreak.percentOff}%.` : ''}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={!items.length} onClick={addAll} className="inline-flex items-center gap-2 rounded-full bg-[#211527] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#33203f] disabled:opacity-40">
                <ShoppingBag className="h-4 w-4" aria-hidden /> Add all to cart
              </button>
              <Link to="/design-studio" className="text-sm font-semibold text-[#211527] underline underline-offset-2">Need your logo printed? Design it first</Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

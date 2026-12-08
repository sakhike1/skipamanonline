import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Heart, Search, ShoppingBag, Trash2, Undo2, X } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/useAuth';
import { useProductData } from '../context/ProductDataContext';
import { useToast } from '../components/ui/ToastProvider';
import StockAlertButton from '../components/product/StockAlertButton';
import type { Color, Product, Size } from '../types';

type Sort = 'recent' | 'name' | 'low' | 'high';
// Same look as the rest of the shop: R1,250.00
const rand = (cents: number) => `R${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',')}`;

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL'];
const sizeRank = (s: string) => { const i = SIZE_ORDER.indexOf(s.toUpperCase()); return i >= 0 ? 100 + i : Number.parseFloat(s) || 999; };
const bySize = (a: string, b: string) => sizeRank(a) - sizeRank(b);
const FALLBACK = '/images/placeholder.png';

/** What can actually be bought: colours and sizes that have stock (backend products) or the listed ones (sample products). */
function options(p: Product) {
  if (p.variants?.length) {
    const inStock = p.variants.filter((v) => v.stock > 0);
    const colours = [...new Set(inStock.map((v) => v.color))];
    return {
      soldOut: inStock.length === 0,
      colours: colours.map((name) => p.colors.find((c) => c.name === name) ?? ({ name, value: '#211527' } as Color)),
      sizesFor: (colour: string) => p.variants!.filter((v) => v.color === colour && v.stock > 0).map((v) => v.size).sort(bySize),
    };
  }
  return { soldOut: p.stock <= 0, colours: p.colors, sizesFor: () => [...p.sizes].sort(bySize) as string[] };
}

const chip = (on: boolean) =>
  `rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${on ? 'bg-[#211527] text-white' : 'bg-white text-[#211527] ring-1 ring-[#211527]/15 hover:ring-[#211527]/40'}`;

function WishCard({ product, onRemove }: { product: Product; onRemove: () => void }) {
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const opt = useMemo(() => options(product), [product]);
  const [colour, setColour] = useState(opt.colours[0]?.name ?? '');
  const sizes = opt.sizesFor(colour);
  const [size, setSize] = useState<string>('');
  const [added, setAdded] = useState(false);
  const activeSize = sizes.includes(size) ? size : sizes.length === 1 ? sizes[0] : '';

  const add = () => {
    if (!activeSize) return;
    const c = opt.colours.find((x) => x.name === colour) ?? opt.colours[0] ?? { name: 'Default', value: '#000000' };
    addToCart(product.id, activeSize as Size, c, 1);
    showToast(`${product.name} (${activeSize}) added to your cart.`, 'success');
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  return (
    <motion.li
      layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#211527]/[0.07]"
    >
      <div className="relative overflow-hidden">
        <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
          <img
            src={product.images[0] || FALLBACK} alt={product.name} loading="lazy"
            onError={(e) => { const t = e.currentTarget; if (!t.src.endsWith(FALLBACK)) t.src = FALLBACK; }}
            className={`aspect-[4/5] w-full bg-[#f3eff5] object-cover transition duration-500 group-hover:scale-[1.03] ${opt.soldOut ? 'opacity-60' : ''}`}
          />
        </Link>
        <button
          type="button" onClick={onRemove} aria-label={`Remove ${product.name} from wishlist`}
          className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-[#211527] shadow transition hover:bg-white hover:text-red-600"
        >
          <X size={16} aria-hidden />
        </button>
        {opt.soldOut && <span className="absolute left-3 top-3 rounded-full bg-[#211527] px-3 py-1 text-xs font-semibold text-white">Sold out</span>}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#211527]/45">{product.category.replace(/-/g, ' ')}</p>
        <div className="mt-1 flex items-start justify-between gap-3">
          <Link to={`/product/${product.id}`} className="font-semibold text-[#211527] hover:underline">{product.name}</Link>
          <span className="shrink-0 font-bold text-[#211527]">{rand(product.price)}</span>
        </div>

        {opt.soldOut ? (
          <StockAlertButton productId={product.id} />
        ) : (
          <>
            {opt.colours.length > 1 && (
              <div className="mt-3 flex items-center gap-2" role="radiogroup" aria-label="Colour">
                {opt.colours.map((c) => (
                  <button
                    key={c.name} type="button" role="radio" aria-checked={c.name === colour} aria-label={c.name} title={c.name}
                    onClick={() => { setColour(c.name); setSize(''); }}
                    className={`h-6 w-6 rounded-full ring-2 ring-offset-2 transition ${c.name === colour ? 'ring-[#211527]' : 'ring-transparent hover:ring-[#211527]/30'}`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size">
              {sizes.map((s) => (
                <button
                  key={s} type="button" role="radio" aria-checked={s === activeSize} onClick={() => setSize(s)}
                  className={`min-w-[2.5rem] rounded-full px-3 py-1.5 text-xs font-semibold transition ${s === activeSize ? 'bg-[#211527] text-white' : 'bg-[#f3eff5] text-[#211527] hover:bg-[#f2ceff]/70'}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              type="button" onClick={add} disabled={!activeSize}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#211527] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#33203f] disabled:cursor-not-allowed disabled:bg-[#211527]/30"
            >
              {added ? <><Check size={16} aria-hidden /> Added</> : <><ShoppingBag size={16} aria-hidden /> {activeSize ? 'Add to cart' : 'Choose a size'}</>}
            </button>
          </>
        )}
      </div>
    </motion.li>
  );
}

const WishlistPage: React.FC = () => {
  const { wishlist, removeFromWishlist, addToWishlist, clearWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { products } = useProductData();

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [category, setCategory] = useState('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [undo, setUndo] = useState<{ product: Product } | null>(null);
  const undoTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  const items = wishlist.map((w) => w.product);
  const categories = ['all', ...new Set(items.map((p) => p.category).filter(Boolean))];
  useEffect(() => { if (category !== 'all' && !categories.includes(category)) setCategory('all'); }, [category, categories]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = wishlist.filter((w) => (category === 'all' || w.product.category === category) && (!q || `${w.product.name} ${w.product.description}`.toLowerCase().includes(q)));
    const by: Record<Sort, (a: typeof list[number], b: typeof list[number]) => number> = {
      recent: (a, b) => b.addedAt.getTime() - a.addedAt.getTime(),
      name: (a, b) => a.product.name.localeCompare(b.product.name),
      low: (a, b) => a.product.price - b.product.price,
      high: (a, b) => b.product.price - a.product.price,
    };
    return [...list].sort(by[sort]).map((w) => w.product);
  }, [wishlist, query, sort, category]);

  const remove = (p: Product) => {
    removeFromWishlist(p.id);
    setUndo({ product: p });
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), 6000);
  };
  const restore = () => { if (undo) addToWishlist(undo.product); setUndo(null); };

  const suggestions = useMemo(
    () => products.filter((p) => !wishlist.some((w) => w.product.id === p.id)).slice(0, 4),
    [products, wishlist],
  );

  return (
    <main className="min-h-screen bg-[#f3eff5] pb-24 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#513a5c]"><Heart className="h-4 w-4" aria-hidden /> Saved for later</p>
            <h1 className="mt-1 text-3xl font-black tracking-[-0.03em] text-[#211527] sm:text-4xl">
              My wishlist{items.length > 0 && <span className="ml-2 text-xl font-semibold text-[#211527]/40">{items.length}</span>}
            </h1>
          </div>
          {items.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm ring-1 ring-[#211527]/10" role="alert">
                <span className="font-semibold text-[#211527]">Remove all {items.length}?</span>
                <button onClick={() => { clearWishlist(); setConfirmClear(false); }} className="rounded-full bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700">Yes, clear</button>
                <button onClick={() => setConfirmClear(false)} className="rounded-full px-3 py-1 font-semibold text-[#211527] hover:bg-[#f3eff5]">Keep</button>
              </div>
            ) : (
              <button onClick={() => setConfirmClear(true)} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#211527]/70 ring-1 ring-[#211527]/10 transition hover:text-red-600">
                <Trash2 size={15} aria-hidden /> Clear all
              </button>
            )
          )}
        </header>

        {!isAuthenticated && (
          <p className="mt-5 rounded-2xl bg-white px-5 py-3 text-sm text-[#513a5c] ring-1 ring-[#211527]/[0.07]">
            This list is saved in this browser only. <Link to="/login" className="font-semibold text-[#211527] underline underline-offset-2">Sign in</Link> to keep it on every device.
          </p>
        )}

        {items.length === 0 ? (
          <section className="mt-8 rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-[#211527]/[0.07] sm:p-12">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#f2ceff]/50 text-[#211527]"><Heart className="h-7 w-7" aria-hidden /></span>
            <h2 className="mt-5 text-xl font-bold text-[#211527]">Nothing saved yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#513a5c]">Tap the heart on anything you like and it will wait for you here, with sizes ready to pick.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/shop" className="rounded-full bg-[#211527] px-6 py-3 text-sm font-semibold text-white hover:bg-[#33203f]">Browse the shop</Link>
              <Link to="/design-studio" className="rounded-full px-6 py-3 text-sm font-semibold text-[#211527] ring-1 ring-[#211527]/20 hover:bg-[#f3eff5]">Design your own</Link>
            </div>
          </section>
        ) : (
          <>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative sm:w-72">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#211527]/40" aria-hidden />
                <input
                  value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your wishlist" aria-label="Search your wishlist"
                  className="w-full rounded-full border border-[#211527]/15 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#211527] focus:ring-2 focus:ring-[#f2ceff]"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-[#513a5c]">
                Sort
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-full border border-[#211527]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#211527] outline-none focus:border-[#211527]">
                  <option value="recent">Recently added</option>
                  <option value="name">Name A to Z</option>
                  <option value="low">Price: low to high</option>
                  <option value="high">Price: high to low</option>
                </select>
              </label>
            </div>

            {categories.length > 2 && (
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
                {categories.map((c) => <button key={c} onClick={() => setCategory(c)} className={chip(c === category)}>{c === 'all' ? 'All' : c.replace(/-/g, ' ')}</button>)}
              </div>
            )}

            {shown.length === 0 ? (
              <p className="mt-10 text-center text-sm text-[#513a5c]">
                No saved items match that. <button onClick={() => { setQuery(''); setCategory('all'); }} className="font-semibold text-[#211527] underline underline-offset-2">Clear filters</button>
              </p>
            ) : (
              <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <AnimatePresence mode="popLayout">
                  {shown.map((p) => <WishCard key={p.id} product={p} onRemove={() => remove(p)} />)}
                </AnimatePresence>
              </ul>
            )}
          </>
        )}

        {suggestions.length > 0 && (
          <section className="mt-14" aria-labelledby="more-title">
            <h2 id="more-title" className="text-lg font-bold text-[#211527]">{items.length ? 'You might also like' : 'Popular right now'}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {suggestions.map((p) => (
                <li key={p.id}>
                  <Link to={`/product/${p.id}`} className="block overflow-hidden rounded-2xl bg-white ring-1 ring-[#211527]/[0.07] transition hover:shadow-md">
                    <img src={p.images[0] || FALLBACK} alt={p.name} loading="lazy" className="aspect-square w-full bg-[#f3eff5] object-cover" />
                    <span className="block px-3 py-2.5"><span className="block truncate text-sm font-semibold text-[#211527]">{p.name}</span><span className="text-xs text-[#513a5c]">{rand(p.price)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <AnimatePresence>
        {undo && (
          <motion.div
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} role="status"
            className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-full bg-[#211527] py-3 pl-5 pr-3 text-sm text-white shadow-xl"
          >
            <span className="max-w-[14rem] truncate">Removed {undo.product.name}</span>
            <button onClick={restore} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 font-semibold hover:bg-white/25"><Undo2 size={14} aria-hidden /> Undo</button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
};

export default WishlistPage;

import React, { useState } from 'react';
import { ArrowLeft, ImagePlus, Plus, X } from 'lucide-react';
import { adminApi, rand, type AdminProduct } from '../../services/adminApi';
import { card, field, PageTitle, pillDark, pillLight, Status, useLoad } from '../../components/admin/ui';
import { useToast } from '../../components/ui/ToastProvider';

type Row = { size: string; color: string; stock: string; saved?: number };

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const totalStock = (p: AdminProduct) => p.variants.reduce((n, v) => n + v.stock, 0);
const label = 'mb-1 block text-xs font-semibold text-[#6b5a73]';

const Editor: React.FC<{ product: AdminProduct | null; onClose: () => void; onSaved: () => void }> = ({ product, onClose, onSaved }) => {
  const { showToast } = useToast();
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? (product.priceCents / 100).toFixed(2) : '');
  const [category, setCategory] = useState(product?.category ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [images, setImages] = useState<string[]>(product?.imageUrls ?? []);
  const [active, setActive] = useState(product?.active ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [rows, setRows] = useState<Row[]>(
    product?.variants.map((v) => ({ size: v.size, color: v.color, stock: String(v.stock), saved: v.stock })) ?? [
      { size: 'M', color: 'Black', stock: '0' },
    ],
  );
  const [busy, setBusy] = useState(false);

  const setRow = (i: number, patch: Partial<Row>) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await adminApi.upload(file);
      setImages((all) => [...all, url]);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not upload the photo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceCents = Math.round(Number(price.replace(',', '.')) * 100);
    if (!(priceCents > 0)) return showToast('Enter a price above R0.', 'error');
    const filled = rows.filter((r) => r.size.trim() && r.color.trim());
    if (filled.some((r) => !/^\d+$/.test(r.stock))) return showToast('Stock must be a whole number.', 'error');
    if (!product && filled.length === 0) return showToast('Add at least one size and colour.', 'error');

    const details = { name: name.trim(), priceCents, category: category.trim().toLowerCase(), description: description.trim(), imageUrls: images, active, featured };
    const toVariant = (r: Row) => ({ size: r.size.trim(), color: r.color.trim(), stock: Number(r.stock) });
    setBusy(true);
    try {
      if (product) {
        await adminApi.updateProduct(product.id, details);
        // Only send rows that changed, so a sale made while this was open is not overwritten
        const changed = filled.filter((r) => r.saved === undefined || r.saved !== Number(r.stock)).map(toVariant);
        if (changed.length) await adminApi.setStock(product.id, changed);
      } else {
        await adminApi.createProduct({ ...details, slug: slugify(details.name), variants: filled.map(toVariant) });
      }
      showToast('Product saved.', 'success');
      onSaved();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save.', 'error');
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={onClose} className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#513a5c] hover:underline">
        <ArrowLeft size={16} aria-hidden />
        All products
      </button>
      <PageTitle title={product ? product.name : 'New product'} />
      <form onSubmit={(e) => void save(e)} className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} space-y-3`}>
          <div>
            <label className={label} htmlFor="p-name">Name</label>
            <input id="p-name" required className={field} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="p-price">Price (R)</label>
              <input id="p-price" required inputMode="decimal" className={field} value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="p-category">Category</label>
              <input id="p-category" required className={field} placeholder="e.g. hoodies" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={label} htmlFor="p-desc">Description</label>
            <textarea id="p-desc" required rows={4} className={`${field} !rounded-2xl`} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Visible in the shop
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Featured on the home page
          </label>

          <div>
            <p className={label}>Photos (the first one is the cover)</p>
            <div className="flex flex-wrap gap-2">
              {images.map((url) => (
                <div key={url} className="relative">
                  <img src={url} alt="" className="h-24 w-24 rounded-2xl bg-[#f4f1f6] object-cover" />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setImages((all) => all.filter((u) => u !== url))}
                    className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-[#211527] text-white"
                  >
                    <X size={13} aria-hidden />
                  </button>
                </div>
              ))}
              <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-2xl border border-dashed border-[#211527]/30 text-[#513a5c] focus-within:ring-2 focus-within:ring-[#5b3df5]">
                <ImagePlus size={22} aria-hidden />
                <span className="sr-only">Add a photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    void addPhoto(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        <section className={`${card} h-fit space-y-3`}>
          <h2 className="text-lg font-bold">Sizes, colours and stock</h2>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.4fr_1fr] gap-2">
              {/* Size and colour are fixed once saved: past orders refer to them */}
              <input aria-label="Size" placeholder="Size" className={field} value={r.size} disabled={r.saved !== undefined} onChange={(e) => setRow(i, { size: e.target.value })} />
              <input aria-label="Colour" placeholder="Colour" className={field} value={r.color} disabled={r.saved !== undefined} onChange={(e) => setRow(i, { color: e.target.value })} />
              <input aria-label={`Stock for ${r.size} ${r.color}`} inputMode="numeric" className={field} value={r.stock} onChange={(e) => setRow(i, { stock: e.target.value })} />
            </div>
          ))}
          <button type="button" className={pillLight} onClick={() => setRows((all) => [...all, { size: '', color: all[all.length - 1]?.color ?? '', stock: '0' }])}>
            <Plus size={16} aria-hidden />
            Add size or colour
          </button>
          <p className="text-xs text-[#6b5a73]">To stop selling one size, set its stock to 0.</p>
          <button type="submit" className={`${pillDark} w-full !py-3`} disabled={busy}>
            {busy ? 'Working…' : 'Save product'}
          </button>
        </section>
      </form>
    </>
  );
};

const AdminProductsPage: React.FC = () => {
  const { data, error, reload } = useLoad(adminApi.products);
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);

  if (editing)
    return (
      <Editor
        product={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          void reload();
        }}
      />
    );

  return (
    <>
      <PageTitle title="Products" hint="What customers can buy. Click one to change its price, photos or stock.">
        <button type="button" className={pillDark} onClick={() => setEditing('new')}>
          <Plus size={16} aria-hidden />
          Add product
        </button>
      </PageTitle>
      <Status error={error} loading={!data && !error} onRetry={reload} />
      {data?.length === 0 && <p className={card}>No products yet.</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((p) => {
          const stock = totalStock(p);
          return (
            <li key={p.id}>
              <button type="button" onClick={() => setEditing(p)} className={`${card} flex w-full items-center gap-4 text-left hover:ring-[#5b3df5]`}>
                {p.imageUrls[0] ? (
                  <img src={p.imageUrls[0]} alt="" className="h-20 w-20 shrink-0 rounded-2xl bg-[#f4f1f6] object-cover" />
                ) : (
                  <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-[#fff0d6] text-center text-[11px] font-semibold text-[#7a4a00]">No photo</span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.name}</span>
                  <span className="block text-sm">{rand(p.priceCents)}</span>
                  <span className={`block text-xs ${stock === 0 ? 'font-semibold text-red-700' : 'text-[#6b5a73]'}`}>
                    {stock === 0 ? 'Out of stock' : `${stock} in stock`}
                    {!p.active && ' · Hidden'}
                    {p.school && ` · ${p.school.name} only`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default AdminProductsPage;

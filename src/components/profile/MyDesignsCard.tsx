import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brush, Trash2 } from 'lucide-react';
import { deleteSavedDesign, listSavedDesigns, type SavedDesign } from '../../services/shopApi';

export default function MyDesignsCard() {
  const [designs, setDesigns] = useState<SavedDesign[] | null>(null);
  useEffect(() => { listSavedDesigns().then(setDesigns).catch(() => setDesigns([])); }, []);
  if (designs === null) return null;

  const remove = async (id: string) => {
    setDesigns((d) => (d ?? []).filter((x) => x.id !== id));
    try { await deleteSavedDesign(id); } catch { listSavedDesigns().then(setDesigns).catch(() => undefined); }
  };

  return (
    <section className="mt-6 rounded-3xl border border-[#211527]/10 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#211527]"><Brush className="h-5 w-5 text-[#211527]/50" aria-hidden /> My designs</h2>
        <Link to="/design-studio" className="text-sm font-semibold text-[#211527] underline underline-offset-2">Open Design Studio</Link>
      </div>
      {designs.length === 0 ? (
        <p className="mt-3 text-sm text-[#211527]/60">Designs you save in the studio show up here, ready to reopen and reorder.</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#211527]/5">
          {designs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#211527]">{d.name}</p>
                <p className="text-xs text-[#211527]/50">Saved {new Date(d.updatedAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link to={`/design-studio?d=${encodeURIComponent(String(d.state.d ?? ''))}`} className="rounded-full bg-[#211527] px-4 py-2 text-xs font-semibold text-white hover:bg-[#33203f]">Open</Link>
                <button onClick={() => remove(d.id)} aria-label={`Delete ${d.name}`} className="grid h-8 w-8 place-items-center rounded-full border border-[#211527]/15 text-[#211527]/60 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-4 w-4" aria-hidden /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';

type Story = {
  title: string;
  theme: string;
  description: string;
  fabrics: string;
  fitNotes: string;
  category: string;
  season: string;
  images: string[];
  styledWith: { id: string; name: string }[];
};

type Props = {
  story: Story;
  pieces: { id: string; name: string; image: string }[];
  onClose: () => void;
};

const heading = 'text-[11px] font-bold uppercase tracking-[0.18em] text-[#6b5a73]';

/** A native modal dialog sits above the site header and keeps keyboard focus inside. */
const StoryDialog: React.FC<Props> = ({ story, pieces, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(0);
  const custom = story.category === 'Custom branding';

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="story-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-5xl overflow-hidden rounded-[2rem] bg-white p-0 text-[#211527] shadow-2xl backdrop:bg-[#150d19]/75 backdrop:backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="relative max-h-[92dvh] overflow-y-auto md:grid md:h-[min(42rem,92dvh)] md:grid-cols-[1.05fr_1fr] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          autoFocus
          className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white text-[#211527] shadow-lg ring-1 ring-[#211527]/10 transition hover:rotate-90 motion-reduce:hover:rotate-0"
        >
          <X size={18} aria-hidden />
        </button>

        <div className="flex min-h-0 flex-col gap-3 bg-[#f3eff5] p-4">
          <div className="relative h-[48dvh] min-h-0 overflow-hidden rounded-[1.5rem] md:h-auto md:flex-1">
            <img src={story.images[shown]} alt={`${story.title}, photo ${shown + 1}`} className="absolute inset-0 h-full w-full object-contain" />
          </div>
          {story.images.length > 1 && (
            <div className="flex shrink-0 gap-2 overflow-x-auto p-0.5">
              {story.images.map((image, i) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setShown(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={i === shown}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white ring-2 transition ${i === shown ? 'ring-[#211527]' : 'opacity-70 ring-transparent hover:opacity-100'}`}
                >
                  <img src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1 px-6 pb-6 pt-7 md:overflow-y-auto md:px-8">
            <div className="flex flex-wrap gap-2 pr-12">
              {[story.category, story.season].map((chip) => (
                <span key={chip} className="rounded-full bg-[#211527]/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                  {chip}
                </span>
              ))}
            </div>
            <h2 id="story-title" className="lb-wide mt-4 text-3xl leading-tight tracking-[-0.02em] text-[#211527] md:text-4xl">
              {story.title}
            </h2>
            <p className="mt-3 text-base font-semibold leading-snug">{story.theme}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#4a3d52]">{story.description}</p>

            <dl className="mt-6 grid gap-3">
              {[
                ['Fabrics', story.fabrics],
                ['Fit notes', story.fitNotes],
              ].map(([term, text]) => (
                <div key={term} className="rounded-2xl border border-[#211527]/10 p-4">
                  <dt className={heading}>{term}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-[#4a3d52]">{text}</dd>
                </div>
              ))}
            </dl>

            {pieces.length > 0 && (
              <>
                <h3 className={`mt-6 ${heading}`}>Pieces in this story</h3>
                <ul className="mt-3 grid grid-cols-3 gap-3">
                  {pieces.map((piece) => (
                    <li key={piece.id}>
                      <Link to="/shop" onClick={onClose} className="group/piece block">
                        <span className="block aspect-square overflow-hidden rounded-2xl bg-[#f3eff5]">
                          <img src={piece.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover/piece:scale-105" />
                        </span>
                        <span className="mt-1.5 block text-xs font-semibold leading-snug text-[#211527]">{piece.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {story.styledWith.length > 0 && (
              <>
                <h3 className={`mt-6 ${heading}`}>Styled with</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {story.styledWith.map((item) => (
                    <Link
                      key={item.id}
                      to="/shop"
                      onClick={onClose}
                      className="rounded-full border border-[#211527]/15 px-4 py-1.5 text-xs font-semibold text-[#211527] transition hover:border-[#211527]"
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="sticky bottom-0 border-t border-[#211527]/10 bg-white p-4 md:px-8">
            <Link
              to={custom ? '/virtual-stylist' : '/shop'}
              onClick={onClose}
              className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#211527] px-6 text-sm font-semibold text-white transition hover:bg-[#33203f]"
            >
              {custom ? 'Request this type of job' : 'Shop this vibe'}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </motion.div>
    </dialog>
  );
};

export default StoryDialog;

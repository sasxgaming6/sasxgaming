import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { GALLERY_ITEMS, type GalleryItem } from '../data/businessContent';
import { SafeImage } from './SafeImage';

type FilterCategory = 'All' | GalleryItem['category'];

const FILTER_OPTIONS: FilterCategory[] = [
  'All',
  'PS Stations',
  'Multiplayer Arena',
  'Venue Interior',
];

export function GallerySection() {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filteredItems =
    selectedCategory === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === selectedCategory);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
      } else if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % filteredItems.length));
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, filteredItems.length]);

  const activeItem = activeIndex !== null ? filteredItems[activeIndex] ?? null : null;

  return (
    <section id="gallery" className="scroll-mt-20 border-b border-white/10 bg-[#07090F] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#10E88A]">Visual Showcase</p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
              PlayStation Stations, Lounge &amp; Centre Atmosphere
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Preview our PlayStation 5 booths, multiplayer console rows, and lounge hangout atmosphere designed for Alanganallur gamers.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter gallery by PlayStation zone"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0D111A] p-1 self-start lg:self-auto"
          >
            {FILTER_OPTIONS.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedCategory(category);
                    setActiveIndex(null);
                  }}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] ${
                    isSelected
                      ? 'bg-[#00D4FF] text-[#05080F]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => {
            const spanClass =
              selectedCategory === 'All' && idx === 0
                ? 'md:col-span-2 lg:col-span-2'
                : 'col-span-1';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D111A] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00D4FF]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] ${spanClass}`}
              >
                <div
                  className={`relative w-full overflow-hidden ${
                    selectedCategory === 'All' && idx === 0
                      ? 'aspect-[16/9] lg:h-full lg:min-h-[320px]'
                      : 'aspect-[4/3]'
                  }`}
                >
                  <SafeImage
                    src={item.imageSrc}
                    alt={`${item.title} — ${item.caption}`}
                    fallbackTitle={item.title}
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/25 to-transparent opacity-90"
                  />
                  <div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#07090F]/75 text-slate-200 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <p className="text-xs font-medium text-[#00D4FF]">{item.category}</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-300">{item.caption}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#0D111A]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="text-xs font-medium text-[#00D4FF]">{activeItem.category}</p>
                <h3 className="font-display text-base font-bold text-white sm:text-lg">{activeItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close preview"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative bg-black">
              <SafeImage
                src={activeItem.imageSrc}
                alt={activeItem.title}
                fallbackTitle={activeItem.title}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-3.5">
              <p className="text-xs text-slate-300 sm:text-sm">{activeItem.caption}</p>
              {filteredItems.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + filteredItems.length) % filteredItems.length)
                    }
                    aria-label="Previous image"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {activeIndex + 1} / {filteredItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % filteredItems.length)}
                    aria-label="Next image"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

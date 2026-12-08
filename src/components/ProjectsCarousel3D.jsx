import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, Pause, Play } from 'lucide-react';

export const ProjectsCarousel3D = ({ projects, active = true }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const total = projects.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (!active || isPaused) return;
    const timer = window.setInterval(goNext, 5200);
    return () => window.clearInterval(timer);
  }, [active, isPaused, goNext]);

  const current = projects[activeIndex];

  return (
    <div
      className="w-full max-w-[530px] select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Sleek Editorial Showcase Frame (Candy Strawberry + Candy Gold) */}
      <div className="relative overflow-hidden rounded-xl border border-candy-strawberry/40 bg-[#100A1B]/88 backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_28px_rgba(255,92,141,0.16)]">
        {/* Top Candy Energy Bar */}
        <div className="h-[2px] w-full bg-gradient-to-r from-candy-strawberry via-candy-gold to-candy-tangerine" />

        {/* Project Visual Preview */}
        <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-black/50 group">
          <img
            key={current.title}
            src={current.img}
            alt={current.title}
            draggable={false}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#100A1B] via-[#100A1B]/25 to-transparent" />

          {/* Floating System Counter Tag */}
          <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#090612]/80 border border-candy-strawberry/45 text-[10px] font-mono font-semibold text-candy-goldLight tracking-[0.2em] uppercase">
            SYS 0{activeIndex + 1} / 0{total}
          </div>

          {/* Quick Preview Prev/Next Controls */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous project"
              className="p-1.5 bg-[#090612]/80 border border-white/15 hover:border-candy-gold text-white hover:text-candy-gold transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next project"
              className="p-1.5 bg-[#090612]/80 border border-white/15 hover:border-candy-gold text-white hover:text-candy-gold transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
              className="p-1.5 bg-[#090612]/80 border border-white/15 hover:border-candy-strawberry text-text-muted hover:text-candy-strawberry transition-colors"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Project Details */}
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg sm:text-xl font-display font-semibold text-white tracking-tight">
                {current.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-text-muted leading-relaxed">
                {current.desc}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <a
              href={current.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-candy-gold text-[#07050E] hover:bg-[#FFF9F2] text-[11px] font-mono font-bold uppercase tracking-[0.16em] transition-colors shadow-[0_0_20px_rgba(255,210,76,0.3)]"
            >
              Launch System <ArrowUpRight className="w-3.5 h-3.5" />
            </a>

            {/* Clickable Project Pills */}
            <div className="flex items-center gap-1.5">
              {projects.map((proj, idx) => {
                const isSel = idx === activeIndex;
                return (
                  <button
                    key={proj.title}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View ${proj.title}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isSel
                        ? 'w-7 bg-gradient-to-r from-candy-strawberry via-candy-gold to-candy-tangerine shadow-[0_0_10px_rgba(255,210,76,0.85)]'
                        : 'w-2 bg-white/25 hover:bg-candy-strawberry/80'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, Pause, Play } from 'lucide-react';

export const ProjectsCarousel3D = ({ projects, active = true, themeMode = 'night' }) => {
  const isDay = themeMode === 'day';
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const total = projects.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  useEffect(() => {
    if (!active || isPaused) return;
    const timer = window.setInterval(goNext, 5200);
    return () => window.clearInterval(timer);
  }, [active, isPaused, goNext]);

  const current = projects[activeIndex];

  return (
    <div
      className="w-full max-w-[548px] select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Sleek Editorial Showcase Frame (Deep Wine + Blush) */}
      <div
        className={`relative overflow-hidden rounded-xl border backdrop-blur-md transition-colors duration-300 ${
          isDay
            ? 'border-[#4A0F24]/20 bg-white/90 shadow-[0_20px_50px_rgba(74,15,36,0.14)]'
            : 'border-blush/35 bg-[#4A0F24]/85 shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_28px_rgba(234,137,162,0.16)]'
        }`}
      >
        {/* Top Accent Bar */}
        <div
          className={`h-[2px] w-full ${
            isDay
              ? 'bg-gradient-to-r from-[#4A0F24] via-[#8F2D49] to-[#F6CBD4]'
              : 'bg-gradient-to-r from-rose via-blush to-rose'
          }`}
        />

        {/* Project Visual Preview */}
        <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-black/50 group">
          <img
            key={current.title}
            src={current.img}
            alt={current.title}
            draggable={false}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div
            className={`absolute inset-0 bg-gradient-to-t ${
              isDay
                ? 'from-white via-white/30 to-transparent'
                : 'from-[#4A0F24] via-[#4A0F24]/30 to-transparent'
            }`}
          />

          {/* Floating System Counter Tag */}
          <div
            className={`absolute top-3 left-3 px-2.5 py-1 border text-[10px] font-mono font-semibold tracking-[0.2em] uppercase ${
              isDay
                ? 'bg-[#FFF6F8]/90 border-[#4A0F24]/25 text-[#4A0F24]'
                : 'bg-[#1D0008]/80 border-rose/45 text-blush-light'
            }`}
          >
            SYS 0{activeIndex + 1} / 0{total}
          </div>

          {/* Quick Preview Prev/Next Controls */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous project"
              className={`p-1.5 max-md:p-2 border transition-colors ${
                isDay
                  ? 'bg-[#FFF6F8]/90 border-[#4A0F24]/25 text-[#4A0F24] hover:border-[#4A0F24] hover:bg-[#FFEAEE]'
                  : 'bg-[#1D0008]/80 border-white/15 hover:border-blush text-white hover:text-blush'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next project"
              className={`p-1.5 max-md:p-2 border transition-colors ${
                isDay
                  ? 'bg-[#FFF6F8]/90 border-[#4A0F24]/25 text-[#4A0F24] hover:border-[#4A0F24] hover:bg-[#FFEAEE]'
                  : 'bg-[#1D0008]/80 border-white/15 hover:border-blush text-white hover:text-blush'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
              className={`p-1.5 max-md:p-2 border transition-colors ${
                isDay
                  ? 'bg-[#FFF6F8]/90 border-[#4A0F24]/25 text-[#6E3B49] hover:border-[#4A0F24] hover:text-[#4A0F24]'
                  : 'bg-[#1D0008]/80 border-white/15 hover:border-rose text-text-muted hover:text-rose'
              }`}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Project Details */}
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3
                className={`text-lg sm:text-xl font-display font-semibold tracking-tight ${
                  isDay ? 'text-[#4A0F24]' : 'text-white'
                }`}
              >
                {current.title}
              </h3>
              <p
                className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
                  isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                }`}
              >
                {current.desc}
              </p>
            </div>
          </div>

          <div
            className={`mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-3 ${
              isDay ? 'border-[#4A0F24]/15' : 'border-white/10'
            }`}
          >
            <a
              href={current.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-kelly text-[#4A0F24] hover:bg-kelly-light text-[11px] font-mono font-bold uppercase tracking-[0.16em] transition-colors shadow-[0_0_20px_rgba(45,201,42,0.38)]"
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
                        ? isDay
                          ? 'w-7 bg-gradient-to-r from-[#4A0F24] via-[#8F2D49] to-[#4A0F24]'
                          : 'w-7 bg-gradient-to-r from-rose via-blush to-rose shadow-[0_0_10px_rgba(246,203,212,0.85)]'
                        : isDay
                          ? 'w-2 bg-[#4A0F24]/20 hover:bg-[#8F2D49]/60'
                          : 'w-2 bg-white/25 hover:bg-rose/80'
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

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, Sparkles } from 'lucide-react';

export const ProjectsCarousel3D = ({ projects }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dragStartX, setDragStartX] = useState(null);
  const total = projects.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Smooth auto-play with pause on hover
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(goNext, 4800);
    return () => clearInterval(timer);
  }, [isPaused, goNext]);

  // Keyboard navigation when focused/viewing
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  const getOffset = (index) => {
    let diff = index - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const handlePointerDown = (e) => setDragStartX(e.clientX);
  const handlePointerUp = (e) => {
    if (dragStartX === null) return;
    const delta = e.clientX - dragStartX;
    if (delta > 50) goPrev();
    else if (delta < -50) goNext();
    setDragStartX(null);
  };

  return (
    <div
      className="relative w-full select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {/* 3D Perspective Stage */}
      <div
        className="relative h-[440px] sm:h-[470px] w-full flex items-center justify-center overflow-visible"
        style={{ perspective: '1400px' }}
      >
        {projects.map((proj, i) => {
          const offset = getOffset(i);
          const absOffset = Math.abs(offset);
          const isActive = offset === 0;
          const isVisible = absOffset <= 2;

          if (!isVisible) return null;

          const translateX = offset * 280;
          const translateZ = isActive ? 70 : -150 * absOffset;
          const rotateY = offset * -28;
          const scale = isActive ? 1 : absOffset === 1 ? 0.84 : 0.68;
          const opacity = isActive ? 1 : absOffset === 1 ? 0.62 : 0.25;
          const zIndex = 30 - absOffset * 10;

          return (
            <motion.div
              key={proj.title}
              onClick={() => !isActive && setActiveIndex(i)}
              animate={{
                x: translateX,
                z: translateZ,
                rotateY,
                scale,
                opacity,
              }}
              transition={{
                type: 'spring',
                stiffness: 240,
                damping: 26,
                mass: 0.85,
              }}
              style={{
                zIndex,
                transformStyle: 'preserve-3d',
              }}
              className={`absolute w-[300px] sm:w-[410px] md:w-[460px] rounded-2xl overflow-hidden transition-shadow duration-500 ${
                isActive
                  ? 'cursor-default border border-cosmic-orange/70 shadow-[0_20px_70px_rgba(255,107,26,0.32),0_0_25px_rgba(255,184,77,0.2)]'
                  : 'cursor-pointer border border-white/10 hover:border-cosmic-orange/40'
              } bg-[#0F0A16]/90 backdrop-blur-xl`}
            >
              {/* Active Top Solar Energy Bar */}
              {isActive && (
                <div className="h-[2px] w-full bg-gradient-to-r from-cosmic-coral via-cosmic-orange to-cosmic-amber" />
              )}

              {/* Image Showcase */}
              <div className="relative h-52 sm:h-60 w-full overflow-hidden bg-black/50 group">
                <img
                  src={proj.img}
                  alt={proj.title}
                  draggable={false}
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isActive ? 'scale-100 group-hover:scale-105 filter contrast-110' : 'filter brightness-75 saturate-75'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F0A16] via-[#0F0A16]/25 to-transparent" />

                {/* Floating System Index Pill */}
                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-cosmic-orange/40 text-[11px] font-mono font-bold text-cosmic-amber tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-cosmic-orange" />
                  SYS 0{i + 1}
                </div>
              </div>

              {/* Card Body — exact original title, desc, and link */}
              <div className="p-6 sm:p-7 flex flex-col justify-between min-h-[195px]">
                <div>
                  <h3
                    className={`text-xl sm:text-2xl font-display font-bold mb-2.5 transition-colors ${
                      isActive ? 'text-solar-gradient' : 'text-white/80'
                    }`}
                  >
                    {proj.title}
                  </h3>
                  <p className="text-text-main/90 text-sm sm:text-base leading-relaxed mb-6">
                    {proj.desc}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <a
                    href={proj.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cosmic-orange to-cosmic-coral text-white text-xs sm:text-sm font-display font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(255,107,26,0.4)] hover:shadow-[0_0_30px_rgba(255,184,77,0.65)] hover:brightness-110 transition-all"
                  >
                    Launch System <ExternalLink className="h-4 w-4" />
                  </a>
                  <span className="text-xs font-mono text-cosmic-teal/80 uppercase tracking-widest">
                    0{i + 1} / 0{total}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Controls Bar: Arrows + Orbital Dot Pagination + Auto-play Toggle */}
      <div className="mt-6 flex flex-col items-center gap-4 px-4">
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            onClick={goPrev}
            aria-label="Previous project"
            className="p-3 rounded-full bg-surface/90 border border-cosmic-orange/35 hover:border-cosmic-amber hover:bg-cosmic-orange/20 hover:shadow-solar text-white transition-all active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Planet-Dot Indicators */}
          <div className="flex items-center gap-2.5">
            {projects.map((proj, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={proj.title}
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View ${proj.title}`}
                  className="relative flex items-center justify-center p-1"
                >
                  <span
                    className={`block rounded-full transition-all duration-300 ${
                      active
                        ? 'w-8 h-2.5 bg-gradient-to-r from-cosmic-amber via-cosmic-orange to-cosmic-coral shadow-[0_0_12px_rgba(255,107,26,0.9)]'
                        : 'w-2.5 h-2.5 bg-white/25 hover:bg-cosmic-amber/70'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            onClick={goNext}
            aria-label="Next project"
            className="p-3 rounded-full bg-surface/90 border border-cosmic-orange/35 hover:border-cosmic-amber hover:bg-cosmic-orange/20 hover:shadow-solar text-white transition-all active:scale-95"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <button
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
            className="p-2.5 rounded-full bg-surface/70 border border-white/15 hover:border-cosmic-orange/50 text-text-muted hover:text-cosmic-amber transition-all"
            title={isPaused ? 'Resume auto-orbit' : 'Pause auto-orbit'}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};

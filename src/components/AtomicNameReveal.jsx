import React, { useEffect, useRef, useState } from 'react';

// ============================================================================
// RAZOR-SHARP ALL-CAPS "ANAS LATHEEF" HERO TITLE
// - Samples exact screen-space NDC stroke coordinates of "ANAS" & "LATHEEF"
//   so the 460 GPU 3D WebGL iridescent atomic spheres spread wide on load,
//   combine directly into the exact letter shapes, and then dissolve away cleanly!
// - After combining, "ANAS LATHEEF" stays 100% crisp, clear, and unobstructed.
// ============================================================================
export const AtomicNameReveal = ({ active = true, letterTargetsRef, onPulseBubbles }) => {
  const nameRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  // Measure rendered ALL CAPS "ANAS" / "LATHEEF" and emit normalized NDC letter target points to WebGL
  useEffect(() => {
    let cancelled = false;

    const sampleTargets = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Proceed with active fonts
      }
      if (cancelled || !nameRef.current || !letterTargetsRef) return;

      const el = nameRef.current;
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const fontSize = parseFloat(style.fontSize) || 88;
      const lineHeight = parseFloat(style.lineHeight) || fontSize * 0.88;

      const off = document.createElement('canvas');
      off.width = Math.max(200, Math.ceil(rect.width) + 24);
      off.height = Math.max(100, Math.ceil(rect.height) + 24);
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.font = `800 ${fontSize}px "Manrope", "Outfit", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('ANAS', 2, 2);
      ctx.fillText('LATHEEF', 2, lineHeight + 2);

      const img = ctx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(4, Math.round(fontSize * 0.068));
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const raw = [];

      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 118) {
            const screenX = rect.left + x;
            const screenY = rect.top + y;
            raw.push({
              ndcX: (screenX / vw) * 2 - 1,
              ndcY: -(screenY / vh) * 2 + 1,
            });
          }
        }
      }

      // Evenly select up to 460 points covering every letter stroke uniformly
      const maxPts = 460;
      const points = [];
      if (raw.length > maxPts) {
        const stride = raw.length / maxPts;
        for (let i = 0; i < maxPts; i++) {
          points.push(raw[Math.floor(i * stride)]);
        }
      } else {
        points.push(...raw);
      }

      letterTargetsRef.current = {
        version: (letterTargetsRef.current?.version || 0) + 1,
        points,
      };
    };

    sampleTargets();
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(sampleTargets, 200);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [letterTargetsRef]);

  // Crystallize crisp ALL CAPS typography right as the 3D atomic spheres finish combining (~1.72s)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const id = window.setTimeout(() => setRevealed(true), prefersReduced ? 0 : 1720);
    return () => window.clearTimeout(id);
  }, []);

  // Track pointer for temrysh.com [data-lit] iridescent illumination across ALL CAPS typography
  useEffect(() => {
    if (!active) return;

    const onPointerMove = (e) => {
      const el = nameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [active]);

  const handleReplay = () => {
    onPulseBubbles?.();
    setRevealed(false);
    window.setTimeout(() => setRevealed(true), 1720);
  };

  return (
    <div
      onClick={handleReplay}
      title="Click to replay atomic combine animation"
      className="relative inline-block pointer-events-auto cursor-pointer select-none"
    >
      <h1
        ref={nameRef}
        className="temrysh-lit-name relative z-10 font-display font-extrabold uppercase tracking-[-0.02em] leading-[0.88] text-[clamp(50px,7.2vw,108px)] transition-all duration-[850ms] ease-[cubic-bezier(0.16,0.8,0.2,1)]"
        style={{
          opacity: revealed ? 1 : 0,
          filter: revealed
            ? 'blur(0px) drop-shadow(0 3px 10px rgba(3,5,14,0.96)) drop-shadow(0 8px 28px rgba(3,5,14,0.9))'
            : 'blur(10px)',
          transform: revealed ? 'translateY(0px) scale(1)' : 'translateY(4px) scale(0.985)',
        }}
      >
        <span className="block">ANAS</span>
        <span className="block">LATHEEF</span>
      </h1>
    </div>
  );
};
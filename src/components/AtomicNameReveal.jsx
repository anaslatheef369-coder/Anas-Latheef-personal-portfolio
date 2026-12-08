import React, { useEffect, useRef, useState } from 'react';

// ============================================================================
// RAZOR-SHARP ALL-CAPS "ANAS LATHEEF" HERO TITLE SYNCED WITH THE 3D WEBGL BUBBLE FIELD
// - Emerges cleanly out of soft focus right as the GPU 3D glass spheres converge
// - Exact temrysh.com cursor-lit iridescent gradient (white -> mint-aqua -> sky blue -> coral-orange)
// - Clicking pulses the real 3D WebGL glass spheres to scatter and reconverge!
// ============================================================================
export const AtomicNameReveal = ({ active = true, onPulseBubbles }) => {
  const nameRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const id = window.setTimeout(() => setRevealed(true), prefersReduced ? 0 : 950);
    return () => window.clearTimeout(id);
  }, []);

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
    window.setTimeout(() => setRevealed(true), 650);
  };

  return (
    <div
      onClick={handleReplay}
      title="Click to pulse 3D glass bubbles"
      className="relative inline-block pointer-events-auto cursor-pointer select-none"
    >
      <h1
        ref={nameRef}
        className="temrysh-lit-name relative z-10 font-display font-extrabold uppercase tracking-[-0.02em] leading-[0.88] text-[clamp(50px,7.2vw,108px)] transition-all duration-[950ms] ease-[cubic-bezier(0.16,0.8,0.2,1)]"
        style={{
          opacity: revealed ? 1 : 0,
          filter: revealed
            ? 'blur(0px) drop-shadow(0 3px 10px rgba(3,5,14,0.98)) drop-shadow(0 10px 32px rgba(3,5,14,0.95))'
            : 'blur(16px)',
          transform: revealed ? 'translateY(0px) scale(1)' : 'translateY(14px) scale(0.96)',
        }}
      >
        <span className="block">ANAS</span>
        <span className="block">LATHEEF</span>
      </h1>
    </div>
  );
};
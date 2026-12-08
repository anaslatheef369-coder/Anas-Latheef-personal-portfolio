import React, { useEffect, useRef } from 'react';

// ============================================================================
// RAZOR-SHARP ALL-CAPS "ANAS LATHEEF" HERO TITLE (ZERO BLUR!)
// - Samples 1,100 dense high-precision stroke points of "ANAS" & "LATHEEF"
//   plus normalized X (0..1) so GPU 3D atomic beads assemble left-to-right
//   and crystallize cleanly into solid crisp typography via a frame-locked clip-path wipe!
// ============================================================================
export const AtomicNameReveal = ({
  active = true,
  letterTargetsRef,
  revealElRef,
  onPulseBubbles,
}) => {
  const localRef = useRef(null);

  const assignRef = (node) => {
    localRef.current = node;
    if (revealElRef) revealElRef.current = node;
  };

  // Sample exact high-density NDC stroke coordinates + horizontal normX (0..1) of rendered "ANAS" / "LATHEEF"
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
      if (cancelled || !localRef.current || !letterTargetsRef) return;

      const el = localRef.current;
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const fontSize = parseFloat(style.fontSize) || 88;
      const lineHeight = parseFloat(style.lineHeight) || fontSize * 0.88;

      const off = document.createElement('canvas');
      off.width = Math.max(220, Math.ceil(rect.width) + 24);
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
      // Strict orthogonal voxel grid so 3D beveled cubes lock flush edge-to-edge with crisp precision!
      const step = Math.max(5, Math.round(fontSize * 0.088));
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const raw = [];
      let minX = off.width;
      let maxX = 1;
      let minY = off.height;
      let maxY = 1;

      for (let y = Math.floor(step * 0.5); y < off.height; y += step) {
        for (let x = Math.floor(step * 0.5); x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 120) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            raw.push({ x, y });
          }
        }
      }

      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      const maxPts = 900;
      const points = [];
      const stride = raw.length > maxPts ? raw.length / maxPts : 1;
      const count = Math.min(maxPts, raw.length);

      for (let i = 0; i < count; i++) {
        const pt = raw[Math.floor(i * stride)];
        points.push({
          ndcX: ((rect.left + pt.x) / vw) * 2 - 1,
          ndcY: -((rect.top + pt.y) / vh) * 2 + 1,
          normX: (pt.x - minX) / spanX,
          normY: (pt.y - minY) / spanY,
        });
      }

      letterTargetsRef.current = {
        version: (letterTargetsRef.current?.version || 0) + 1,
        cellNdcW: (step / vw) * 2,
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

  // Track pointer for crisp temrysh.com iridescent sheen across ALL CAPS typography
  useEffect(() => {
    if (!active) return;

    const onPointerMove = (e) => {
      const el = localRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [active]);

  const handleReplay = () => {
    if (localRef.current) {
      localRef.current.style.opacity = '0';
      localRef.current.style.clipPath = 'inset(-8% 100% -8% -8%)';
    }
    onPulseBubbles?.();
  };

  return (
    <div
      onClick={handleReplay}
      title="Click to replay 3D atomic assembly"
      className="relative inline-block pointer-events-auto cursor-pointer select-none"
    >
      <h1
        ref={assignRef}
        className="temrysh-lit-name relative z-10 font-display font-extrabold uppercase tracking-[-0.02em] leading-[0.88] text-[clamp(50px,7.2vw,108px)] will-change-[clip-path,opacity]"
        style={{
          opacity: 0,
          clipPath: 'inset(-8% 100% -8% -8%)',
          filter: 'drop-shadow(0 3px 12px rgba(3,5,14,0.92))',
        }}
      >
        <span className="block">ANAS</span>
        <span className="block">LATHEEF</span>
      </h1>
    </div>
  );
};
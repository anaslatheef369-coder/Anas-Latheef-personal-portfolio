import React, { useCallback, useEffect, useRef } from 'react';

// ============================================================================
// RAZOR-SHARP ALL-CAPS "ANAS LATHEEF" HERO TITLE (PIXEL-LOCKED TO 3D CUBES!)
// - Reads each individual glyph's exact DOM Range bounding rect so CSS
//   letter-spacing, kerning, webfont metrics, and line-height match 1:1.
// - Computes NDC coordinates against clientWidth/clientHeight (matching the
//   fixed inset-0 WebGL canvas excluding scrollbars) and normalizes normX
//   strictly across the h1 rect so the 3D cube flip-out and HTML clip-path
//   wipe lock to the exact same column on every frame and viewport.
// ============================================================================
const MAX_VOXEL_POINTS = 1350;

export const AtomicNameReveal = ({
  active = true,
  letterTargetsRef,
  revealElRef,
  onPulseBubbles,
}) => {
  const localRef = useRef(null);
  const line1Ref = useRef(null);
  const line2Ref = useRef(null);

  const assignRef = (node) => {
    localRef.current = node;
    if (revealElRef) revealElRef.current = node;
  };

  const sampleNow = useCallback(() => {
    const el = localRef.current;
    const l1 = line1Ref.current;
    const l2 = line2Ref.current;
    if (!el || !l1 || !l2 || !letterTargetsRef) return;

    const h1Rect = el.getBoundingClientRect();
    if (h1Rect.width < 10 || h1Rect.height < 10) return;

    const style = window.getComputedStyle(el);
    const fontSize = parseFloat(style.fontSize) || 88;
    const fontWeight = style.fontWeight || '800';
    const fontFamily = style.fontFamily || '"Manrope", "Outfit", sans-serif';

    const pad = 20;
    const off = document.createElement('canvas');
    off.width = Math.max(160, Math.ceil(h1Rect.width) + pad * 2);
    off.height = Math.max(80, Math.ceil(h1Rect.height) + pad * 2);
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    const refMetrics = ctx.measureText('H');
    const fontAscent = refMetrics.fontBoundingBoxAscent ?? fontSize * 0.85;
    const fontDescent = refMetrics.fontBoundingBoxDescent ?? fontSize * 0.22;
    const emHeight = fontAscent + fontDescent;

    // Render every character at its exact browser-laid-out DOM Range coordinates
    const range = document.createRange();
    const lines = [l1, l2];

    for (let li = 0; li < lines.length; li++) {
      const span = lines[li];
      const textNode = span.firstChild;
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) continue;

      const text = textNode.textContent || '';
      const spanRect = span.getBoundingClientRect();

      // Determine exact CSS alphabetic baseline inside the line box
      range.selectNodeContents(textNode);
      const textRangeRect = range.getBoundingClientRect();
      const useRangeTop =
        textRangeRect.height > fontSize * 0.5 &&
        Math.abs(textRangeRect.height - emHeight) < fontSize * 0.35;
      const baselineViewportY = useRangeTop
        ? textRangeRect.top + fontAscent
        : spanRect.top + (spanRect.height - emHeight) * 0.5 + fontAscent;

      const drawY = baselineViewportY - h1Rect.top + pad;

      for (let ci = 0; ci < text.length; ci++) {
        const ch = text[ci];
        if (ch === ' ') continue;
        range.setStart(textNode, ci);
        range.setEnd(textNode, ci + 1);
        const charRect = range.getBoundingClientRect();
        const drawX = charRect.left - h1Rect.left + pad;
        ctx.fillText(ch, drawX, drawY);
      }
    }

    const img = ctx.getImageData(0, 0, off.width, off.height).data;
    const vw = Math.max(1, document.documentElement.clientWidth || window.innerWidth);
    const vh = Math.max(1, document.documentElement.clientHeight || window.innerHeight);

    // Pick strict orthogonal voxel grid step with zero skipped cells (stride = 1)
    let step = Math.max(5, Math.round(fontSize * 0.086));
    let raw = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      raw = [];
      for (let y = Math.floor(step * 0.5); y < off.height; y += step) {
        for (let x = Math.floor(step * 0.5); x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 118) {
            raw.push({ x, y });
          }
        }
      }
      if (raw.length <= MAX_VOXEL_POINTS) break;
      step += 1;
    }

    const h1W = Math.max(1, h1Rect.width);
    const h1H = Math.max(1, h1Rect.height);
    const points = new Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      const pt = raw[i];
      const screenX = h1Rect.left + (pt.x - pad);
      const screenY = h1Rect.top + (pt.y - pad);
      points[i] = {
        ndcX: (screenX / vw) * 2 - 1,
        ndcY: -(screenY / vh) * 2 + 1,
        normX: Math.max(0, Math.min(1, (screenX - h1Rect.left) / h1W)),
        normY: Math.max(0, Math.min(1, (screenY - h1Rect.top) / h1H)),
      };
    }

    const minNdcX = (h1Rect.left / vw) * 2 - 1;
    const maxNdcX = (h1Rect.right / vw) * 2 - 1;
    const centerNdcY = -((h1Rect.top + h1H * 0.5) / vh) * 2 + 1;

    letterTargetsRef.current = {
      version: (letterTargetsRef.current?.version || 0) + 1,
      cellNdcW: (step / vw) * 2,
      cellNdcH: (step / vh) * 2,
      minNdcX,
      maxNdcX,
      centerNdcY,
      points,
    };
  }, [letterTargetsRef]);

  // Sample once fonts & layout settle, and keep locked on resize / font-load
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const runAfterFonts = async () => {
      try {
        if (document.fonts) {
          await document.fonts.load('800 96px "Manrope"').catch(() => {});
          await document.fonts.ready;
        }
      } catch {
        // Proceed with active fonts
      }
      if (cancelled) return;
      rafId = requestAnimationFrame(() => {
        if (!cancelled) sampleNow();
      });
    };

    runAfterFonts();

    let resizeTimer = 0;
    const scheduleResample = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!cancelled) sampleNow();
      }, 120);
    };

    window.addEventListener('resize', scheduleResample, { passive: true });
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && localRef.current) {
      ro = new ResizeObserver(scheduleResample);
      ro.observe(localRef.current);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', scheduleResample);
      if (ro) ro.disconnect();
    };
  }, [sampleNow]);

  // Track pointer for crisp iridescent sheen across ALL CAPS typography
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
    sampleNow();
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
        <span ref={line1Ref} className="block">ANAS</span>
        <span ref={line2Ref} className="block">LATHEEF</span>
      </h1>
    </div>
  );
};

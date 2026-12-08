import React, { useEffect, useRef, useCallback, useState } from 'react';

// ============================================================================
// TEMRYSH.COM-INSPIRED BUBBLE COALESCENCE -> CRISP "ANAS LATHEEF" NAME REVEAL
// Stage 1 (0.00s - 0.65s): Smooth 3D glass bubbles swarm inward from across the hero
// Stage 2 (0.65s - 1.50s): All bubbles pack tightly into a glowing iridescent core
// Stage 3 (1.50s - 2.45s): The glowing core blooms into the exact silhouette of
//                          "Anas Latheef" and reveals razor-sharp cursor-lit typography
// Stage 4 (2.45s+):        Living breathing 3D glass bubbles softly cradle & backlight
//                          the crisp name with cursor point-lighting & click-to-replay
// ============================================================================

function sampleSmoothLetterBubbles(nameRect) {
  const relLeft = nameRect.left;
  const relTop = nameRect.top;
  const textW = Math.max(180, Math.ceil(nameRect.width));
  const textH = Math.max(80, Math.ceil(nameRect.height));

  // Sample the exact rendered font size & geometry of "Anas" / "Latheef"
  const off = document.createElement('canvas');
  off.width = textW + 24;
  off.height = textH + 24;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return [];

  const computedFontSize = Math.max(42, Math.min(118, textH * 0.52));
  octx.font = `700 ${computedFontSize}px "Manrope", "Outfit", sans-serif`;
  octx.fillStyle = '#FFFFFF';
  octx.textAlign = 'left';
  octx.textBaseline = 'top';
  octx.fillText('Anas', 4, 2);
  octx.fillText('Latheef', 4, computedFontSize * 0.9);

  const img = octx.getImageData(0, 0, off.width, off.height).data;
  const candidates = [];
  const step = Math.max(7, Math.round(computedFontSize * 0.11));

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      if (img[(y * off.width + x) * 4 + 3] > 110) {
        candidates.push({
          lx: relLeft + x + (Math.random() - 0.5) * 3,
          ly: relTop + y + (Math.random() - 0.5) * 3,
        });
      }
    }
  }

  // Subsample evenly to ~165 lush, large, silky 3D spheres (never tiny rough dots!)
  const maxLetterBubbles = 165;
  const selected = [];
  if (candidates.length > maxLetterBubbles) {
    const stride = candidates.length / maxLetterBubbles;
    for (let i = 0; i < maxLetterBubbles; i++) {
      selected.push(candidates[Math.floor(i * stride)]);
    }
  } else {
    selected.push(...candidates);
  }

  // Add ~30 soft floating outer glass bubbles cradling the name perimeter
  const centerX = relLeft + textW * 0.48;
  const centerY = relTop + textH * 0.5;
  const totalCount = selected.length + 30;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const spheres = [];

  for (let i = 0; i < totalCount; i++) {
    const isHalo = i >= selected.length;
    const tIdx = i / Math.max(1, totalCount - 1);

    // Core position: tightly packed glowing 3D Fibonacci sphere centered right at the name!
    const layer = Math.pow((i + 0.5) / totalCount, 0.42);
    const fy = 1 - tIdx * 2;
    const fr = Math.sqrt(Math.max(0, 1 - fy * fy));
    const fTheta = goldenAngle * i;
    const coreScale = Math.min(110, Math.max(74, textH * 0.56));
    const coreR = (0.16 + layer * 0.84) * coreScale;

    const coreX = centerX + Math.cos(fTheta) * fr * coreR;
    const coreY = centerY + fy * coreR;
    const coreZ = Math.sin(fTheta) * fr * (0.2 + layer * 0.8);

    // Letter-formed position (cradling & filling the exact silhouette of "Anas Latheef")
    let letterX;
    let letterY;
    let letterZ;
    if (!isHalo) {
      letterX = selected[i].lx;
      letterY = selected[i].ly;
      letterZ = (Math.random() - 0.5) * 0.9;
    } else {
      const ang = ((i - selected.length) / 30) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const rx = textW * 0.58 + 18 + Math.random() * 34;
      const ry = textH * 0.58 + 16 + Math.random() * 28;
      letterX = centerX + Math.cos(ang) * rx;
      letterY = centerY + Math.sin(ang) * ry;
      letterZ = -0.35 + (Math.random() - 0.5) * 0.6;
    }

    // Scattered opening position: wide loose swarm across the hero stage!
    const scatterAng = Math.random() * Math.PI * 2;
    const scatterDist = 175 + Math.random() * 240;
    const startX = centerX + Math.cos(scatterAng) * scatterDist * 1.25;
    const startY = centerY + Math.sin(scatterAng) * scatterDist * 0.85;
    const startZ = (Math.random() - 0.5) * 1.4;

    // Aqua + Candy Blue + Candy Orange iridescent palette
    const roll = Math.random();
    const tint = roll < 0.46 ? 'aqua' : roll < 0.78 ? 'blue' : 'orange';

    spheres.push({
      x: startX,
      y: startY,
      z: startZ,
      vx: 0,
      vy: 0,
      vz: 0,
      startX,
      startY,
      startZ,
      coreX,
      coreY,
      coreZ,
      letterX,
      letterY,
      letterZ,
      centerX,
      centerY,
      isHalo,
      layer,
      tint,
      // Smooth lush 3D glass sphere radii (large & silky, never rough pixelated dots!)
      radius: isHalo
        ? 9 + Math.random() * 11
        : Math.max(9.5, computedFontSize * 0.13) + Math.random() * 6.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.8,
    });
  }

  return spheres;
}

export const AtomicNameReveal = ({ active = true }) => {
  const wrapRef = useRef(null);
  const nameRef = useRef(null);
  const canvasRef = useRef(null);
  const spheresRef = useRef([]);
  const pointerRef = useRef({ x: 0, y: 0, inside: false });
  const startTimeRef = useRef(0);
  const rafRef = useRef(0);
  const revealedRef = useRef(false);
  const [nameVisible, setNameVisible] = useState(false);

  const replaySequence = useCallback(() => {
    const spheres = spheresRef.current;
    for (let i = 0; i < spheres.length; i++) {
      const s = spheres[i];
      const ang = Math.random() * Math.PI * 2;
      const dist = 170 + Math.random() * 230;
      s.startX = s.centerX + Math.cos(ang) * dist * 1.2;
      s.startY = s.centerY + Math.sin(ang) * dist * 0.85;
      s.x = s.startX;
      s.y = s.startY;
      s.z = s.startZ;
      s.vx = 0;
      s.vy = 0;
      s.vz = 0;
    }
    startTimeRef.current = performance.now();
    revealedRef.current = false;
    setNameVisible(false);
  }, []);

  // Measure rendered <h1> in full-viewport coordinates so bubbles sweep in seamlessly with zero rectangular edge clipping
  useEffect(() => {
    let cancelled = false;

    const setup = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Proceed with active fonts
      }
      if (cancelled) return;

      const nameEl = nameRef.current;
      const canvas = canvasRef.current;
      if (!nameEl || !canvas) return;

      const nameRect = nameEl.getBoundingClientRect();
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      spheresRef.current = sampleSmoothLetterBubbles(nameRect);
      startTimeRef.current = performance.now();
      revealedRef.current = false;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setNameVisible(prefersReduced);
    };

    setup();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setup, 200);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Global pointer tracking for smooth cursor light across bubbles AND [data-lit] typography
  useEffect(() => {
    if (!active) return;

    const onPointerMove = (e) => {
      const canvas = canvasRef.current;
      const nameEl = nameRef.current;
      if (canvas) {
        const cr = canvas.getBoundingClientRect();
        pointerRef.current.x = e.clientX - cr.left;
        pointerRef.current.y = e.clientY - cr.top;
        pointerRef.current.inside = true;
      }
      if (nameEl) {
        const nr = nameEl.getBoundingClientRect();
        nameEl.style.setProperty('--mx', `${(e.clientX - nr.left).toFixed(1)}px`);
        nameEl.style.setProperty('--my', `${(e.clientY - nr.top).toFixed(1)}px`);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [active]);

  // Smooth 60fps Depth-Sorted 3D Frosted/Glass Bubble Coalescence Loop
  useEffect(() => {
    if (!active) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lastTs = performance.now();

    const draw = (now) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.width / dpr;
      const ch = canvas.height / dpr;
      const spheres = spheresRef.current;
      const elapsed = (now - startTimeRef.current) / 1000;
      const t = now * 0.001;

      ctx.clearRect(0, 0, cw, ch);

      if (spheres.length === 0) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      const cx = spheres[0].centerX;
      const cy = spheres[0].centerY;

      // Trigger crisp vector typography reveal right as bubbles bloom from glowing core into "Anas Latheef"!
      if (!revealedRef.current && (prefersReduced || elapsed >= 1.72)) {
        revealedRef.current = true;
        setNameVisible(true);
      }

      // Phase intensity curves
      const inCorePhase = !prefersReduced && elapsed < 1.55;
      const corePulse = prefersReduced
        ? 0.25
        : elapsed < 1.55
          ? Math.min(1, Math.max(0.25, elapsed / 1.15))
          : Math.max(0.32, 1 - (elapsed - 1.55) * 0.65);

      const ptr = pointerRef.current;
      const lightX = ptr.inside ? ptr.x : cx + Math.sin(t * 0.65) * 75;
      const lightY = ptr.inside ? ptr.y : cy + Math.cos(t * 0.55) * 45;

      // 1. Subsurface Ambient Incandescent Glow (peaks brightly as bubbles pack into the core!)
      const glowR = inCorePhase ? 175 : 220;
      const bgGlow = ctx.createRadialGradient(
        cx + (lightX - cx) * 0.22,
        cy + (lightY - cy) * 0.22,
        14,
        cx,
        cy,
        glowR
      );
      bgGlow.addColorStop(0, `rgba(255, 248, 232, ${(0.36 * corePulse).toFixed(3)})`);
      bgGlow.addColorStop(0.3, `rgba(88, 255, 245, ${(0.22 * corePulse).toFixed(3)})`);
      bgGlow.addColorStop(0.62, `rgba(87, 184, 255, ${(0.14 * corePulse).toFixed(3)})`);
      bgGlow.addColorStop(0.84, `rgba(255, 140, 66, ${(0.08 * corePulse).toFixed(3)})`);
      bgGlow.addColorStop(1, 'rgba(7, 5, 14, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Subtle temrysh.com floor water-ripple rings during core convergence & settle
      const rippleY = cy + 108;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const cyc = (t * 0.28 + rIdx * 0.33) % 1;
        const rx = 38 + cyc * 155;
        const ry = rx * 0.17;
        ctx.beginPath();
        ctx.ellipse(cx, rippleY, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(116, 232, 255, ${((1 - cyc) * (inCorePhase ? 0.24 : 0.12)).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3. Step silky spring physics for each 3D glass sphere
      const rotY = t * 0.85;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);

      for (let i = 0; i < spheres.length; i++) {
        const s = spheres[i];

        if (prefersReduced) {
          s.x = s.letterX;
          s.y = s.letterY;
          s.z = s.letterZ;
        } else if (elapsed < 1.5) {
          // Stage 1 & 2: All bubbles swarm together and rotate inside a tight glowing 3D core!
          const ox = s.coreX - cx;
          const oz = s.coreZ * 75;
          const rx = ox * cosR - oz * sinR;
          const rz = (ox * sinR + oz * cosR) / 75;
          const gy = s.coreY + Math.sin(t * 2.2 + s.phase) * 4;

          const pull = elapsed < 0.55 ? 4.4 : 7.8;
          s.vx += (cx + rx - s.x) * pull * dt;
          s.vy += (gy - s.y) * pull * dt;
          s.vz += (rz - s.z) * pull * dt;
          const damp = Math.exp(-4.6 * dt);
          s.vx *= damp;
          s.vy *= damp;
          s.vz *= damp;
          s.x += s.vx * dt * 2.6;
          s.y += s.vy * dt * 2.6;
          s.z += s.vz * dt * 2.6;
        } else {
          // Stage 3 & 4: Core blooms smoothly into "Anas Latheef" contours & cradles the crisp name!
          const floatX = Math.sin(t * s.speed + s.phase) * (s.isHalo ? 6.5 : 2.6);
          const floatY = Math.cos(t * s.speed * 0.9 + s.phase) * (s.isHalo ? 6.0 : 2.4);
          let gx = s.letterX + floatX;
          let gy = s.letterY + floatY;

          // Gentle interactive water-parting around cursor once formed
          if (ptr.inside && elapsed > 2.2) {
            const pdx = s.x - ptr.x;
            const pdy = s.y - ptr.y;
            const d2 = pdx * pdx + pdy * pdy;
            const repelR = 76;
            if (d2 < repelR * repelR && d2 > 1) {
              const d = Math.sqrt(d2);
              const push = (1 - d / repelR) * 26;
              gx += (pdx / d) * push;
              gy += (pdy / d) * push;
            }
          }

          s.vx += (gx - s.x) * 6.4 * dt;
          s.vy += (gy - s.y) * 6.4 * dt;
          s.vz += (s.letterZ - s.z) * 5.0 * dt;
          const damp = Math.exp(-5.0 * dt);
          s.vx *= damp;
          s.vy *= damp;
          s.vz *= damp;
          s.x += s.vx * dt * 2.4;
          s.y += s.vy * dt * 2.4;
          s.z += s.vz * dt * 2.4;
        }
      }

      // Painter's sort back-to-front by Z so overlapping frosted spheres look genuinely 3D!
      const sorted = spheres.slice().sort((a, b) => a.z - b.z);

      // Once crisp text is revealed, slightly soften behind-text sphere alpha so "Anas Latheef" pops razor-sharp!
      const settleBlend = prefersReduced ? 1 : Math.max(0, Math.min(1, (elapsed - 1.75) / 0.85));

      for (let i = 0; i < sorted.length; i++) {
        const s = sorted[i];
        const persp = 1 + s.z * 0.16;
        // Slightly fuller spheres in core, elegantly tapered behind settled crisp letters
        const r = Math.max(4, s.radius * persp * (1.14 - settleBlend * 0.2));

        const coreDist = Math.hypot(s.x - cx, s.y - cy) / 130;
        const cursorDist = Math.hypot(s.x - lightX, s.y - lightY) / 210;
        const coreHeat = inCorePhase ? Math.max(0, 1 - coreDist) : Math.max(0, 0.45 - coreDist * 0.35);
        const lightHit = Math.max(0, 1 - cursorDist);
        const illum = Math.min(1, coreHeat * 0.95 + lightHit * 0.82);

        // Specular catchlight angled toward dynamic cursor light
        const ldx = (lightX - s.x) / 260;
        const ldy = (lightY - s.y) / 260;
        const hx = s.x - r * 0.25 + Math.max(-0.35, Math.min(0.35, ldx)) * r;
        const hy = s.y - r * 0.28 + Math.max(-0.35, Math.min(0.35, ldy)) * r;

        // Smooth alpha ramp: vivid during convergence, translucent frosted backdrop once crisp letters appear
        const alphaScale = s.isHalo
          ? 0.56 + lightHit * 0.34
          : 0.96 - settleBlend * 0.40 + lightHit * 0.20;

        ctx.globalAlpha = Math.max(0.22, Math.min(1, alphaScale));

        const grad = ctx.createRadialGradient(hx, hy, r * 0.06, s.x, s.y, r);

        if (illum > 0.64) {
          // Luminous core / directly cursor-lit spheres: white-aqua / candy-orange incandescent glass
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          grad.addColorStop(
            0.38,
            s.tint === 'orange' ? 'rgba(255, 198, 138, 0.88)' : 'rgba(156, 255, 248, 0.90)'
          );
          grad.addColorStop(
            0.76,
            s.tint === 'orange' ? 'rgba(255, 136, 62, 0.74)' : 'rgba(72, 178, 255, 0.76)'
          );
          grad.addColorStop(1, 'rgba(34, 92, 188, 0.26)');
        } else if (illum > 0.28) {
          // Translucent frosted Aqua / Candy Blue / Candy Orange glass spheres
          const bright =
            s.tint === 'orange'
              ? 'rgba(255, 176, 112, 0.78)'
              : s.tint === 'aqua'
                ? 'rgba(104, 248, 240, 0.80)'
                : 'rgba(110, 196, 255, 0.80)';
          const mid =
            s.tint === 'orange'
              ? 'rgba(248, 124, 52, 0.56)'
              : s.tint === 'aqua'
                ? 'rgba(34, 186, 206, 0.58)'
                : 'rgba(46, 130, 232, 0.58)';

          grad.addColorStop(0, bright);
          grad.addColorStop(0.55, mid);
          grad.addColorStop(0.88, 'rgba(18, 44, 108, 0.62)');
          grad.addColorStop(1, 'rgba(10, 18, 48, 0.22)');
        } else {
          // Deep obsidian-navy frosted glass spheres blending seamlessly into space (temrysh.com signature!)
          grad.addColorStop(
            0,
            s.tint === 'orange' ? 'rgba(255, 146, 82, 0.38)' : 'rgba(92, 206, 255, 0.38)'
          );
          grad.addColorStop(0.48, 'rgba(20, 46, 104, 0.50)');
          grad.addColorStop(0.88, 'rgba(10, 18, 46, 0.62)');
          grad.addColorStop(1, 'rgba(7, 10, 24, 0.16)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Delicate thin-film Fresnel specular rim
        if (illum > 0.25 && r > 6) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, r - 0.5, 0, Math.PI * 2);
          ctx.strokeStyle =
            s.tint === 'orange'
              ? `rgba(255, 184, 118, ${(illum * 0.44).toFixed(3)})`
              : `rgba(156, 244, 255, ${(illum * 0.48).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active]);

  return (
    <div
      ref={wrapRef}
      onClick={replaySequence}
      title="Click to replay bubble reveal"
      className="relative inline-block pointer-events-auto cursor-pointer select-none"
    >
      {/* Full-viewport 3D Glass Bubbles Canvas — zero rectangular edge clipping! */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0 block"
      />

      {/* Razor-Sharp Vector Typography emerging directly out of the converged glowing glass bubbles */}
      <h1
        ref={nameRef}
        className="temrysh-lit-name relative z-10 font-display font-semibold tracking-[-0.04em] leading-[0.88] text-[clamp(56px,8.2vw,118px)] transition-all duration-[950ms] ease-[cubic-bezier(0.16,0.8,0.2,1)]"
        style={{
          opacity: nameVisible ? 1 : 0,
          filter: nameVisible
            ? 'blur(0px) drop-shadow(0 2px 6px rgba(5,4,14,0.96)) drop-shadow(0 6px 26px rgba(5,4,14,0.92)) drop-shadow(0 0 18px rgba(88,255,245,0.25))'
            : 'blur(16px)',
          transform: nameVisible ? 'translateY(0px) scale(1)' : 'translateY(10px) scale(0.95)',
        }}
      >
        <span className="block">Anas</span>
        <span className="block">Latheef</span>
      </h1>
    </div>
  );
};

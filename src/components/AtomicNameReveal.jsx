import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Sparkles } from 'lucide-react';

// Glossy Aqua + Candy Blue + Candy Orange bubble color specs
const BUBBLE_PALETTE = [
  // Luminous Aqua (weighted strongly for signature aqua bubble look)
  { fill: 'rgba(56, 242, 232, 0.28)', rim: '#58FFF5', glow: 'rgba(56, 242, 232, 0.65)', reflex: '#57B8FF' },
  { fill: 'rgba(34, 224, 218, 0.30)', rim: '#7CFFF9', glow: 'rgba(88, 255, 245, 0.60)', reflex: '#FF9B42' },
  // Candy Blue
  { fill: 'rgba(87, 184, 255, 0.30)', rim: '#7FD0FF', glow: 'rgba(87, 184, 255, 0.68)', reflex: '#38F2E8' },
  { fill: 'rgba(52, 148, 255, 0.32)', rim: '#57B8FF', glow: 'rgba(64, 165, 255, 0.65)', reflex: '#FFA85C' },
  // Candy Orange
  { fill: 'rgba(255, 140, 66, 0.32)', rim: '#FF9E54', glow: 'rgba(255, 140, 66, 0.68)', reflex: '#58FFF5' },
  { fill: 'rgba(255, 166, 77, 0.30)', rim: '#FFB668', glow: 'rgba(255, 158, 84, 0.62)', reflex: '#57B8FF' },
];

// Pre-render ultra-crisp glossy 3D bubble sprites once for silky 60fps rendering
function createBubbleSprites() {
  const size = 48;
  const half = size / 2;
  const radius = half - 5;

  return BUBBLE_PALETTE.map((spec) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    // 1. Soft outer luminescent halo
    const aura = ctx.createRadialGradient(half, half, radius * 0.45, half, half, half);
    aura.addColorStop(0, spec.fill);
    aura.addColorStop(0.72, spec.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(half, half, half, 0, Math.PI * 2);
    ctx.fill();

    // 2. Translucent glassy sphere interior (clear center -> colorful refracted rim)
    const body = ctx.createRadialGradient(
      half - radius * 0.25,
      half - radius * 0.25,
      radius * 0.08,
      half,
      half,
      radius
    );
    body.addColorStop(0, 'rgba(240, 255, 255, 0.22)');
    body.addColorStop(0.55, spec.fill);
    body.addColorStop(0.86, spec.glow);
    body.addColorStop(1, spec.rim);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(half, half, radius, 0, Math.PI * 2);
    ctx.fill();

    // 3. Iridescent counter-refraction crescent on lower-right edge (candy blue/orange/aqua sheen)
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, radius - 1.5, 0.15, Math.PI * 0.72);
    ctx.strokeStyle = spec.reflex;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // 4. Crisp outer glassy bubble membrane
    ctx.beginPath();
    ctx.arc(half, half, radius, 0, Math.PI * 2);
    ctx.strokeStyle = spec.rim;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 5. Sharp glossy specular catchlight (upper-left wet shine)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.ellipse(
      half - radius * 0.34,
      half - radius * 0.34,
      radius * 0.28,
      radius * 0.17,
      -Math.PI / 4,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Secondary micro-sparkle dot
    ctx.fillStyle = 'rgba(225, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(half - radius * 0.12, half - radius * 0.56, radius * 0.09, 0, Math.PI * 2);
    ctx.fill();

    return c;
  });
}

export const AtomicNameReveal = ({ active = true }) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const spritesRef = useRef([]);
  const bubblesRef = useRef([]);
  const ambientBubblesRef = useRef([]);
  const phaseRef = useRef({ startTime: 0, settled: false });
  const pointerRef = useRef({ x: -9999, y: -9999, inside: false });
  const rafRef = useRef(0);
  const [formed, setFormed] = useState(false);

  const sampleBubbles = useCallback((width, height) => {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(width));
    off.height = Math.max(1, Math.floor(height));
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return { particles: [], ambient: [] };

    octx.clearRect(0, 0, off.width, off.height);

    // Responsive bold geometric display font for crisp bubbly letter silhouettes
    const fontSize = Math.max(36, Math.min(82, Math.floor(width * 0.148)));
    octx.font = `900 ${fontSize}px "Outfit", "Manrope", sans-serif`;
    octx.fillStyle = '#FFFFFF';
    octx.textAlign = 'left';
    octx.textBaseline = 'middle';

    const line1Y = height * 0.34;
    const line2Y = height * 0.72;
    octx.fillText('ANAS', 6, line1Y);
    octx.fillText('LATHEEF', 6, line2Y);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    // Slightly roomier step so every individual glossy aqua bubble reads unmistakably as a sphere!
    const step = width < 380 ? 4 : 5;
    const particles = [];

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        const alpha = img[(y * off.width + x) * 4 + 3];
        if (alpha > 118) {
          // Weighted mix: ~45% luminous aqua, ~30% candy blue, ~25% candy orange
          const roll = Math.random();
          let spriteIdx = 0;
          if (roll < 0.25) spriteIdx = 0;       // Aqua 1
          else if (roll < 0.45) spriteIdx = 1;  // Aqua 2
          else if (roll < 0.62) spriteIdx = 2;  // Candy Blue 1
          else if (roll < 0.76) spriteIdx = 3;  // Candy Blue 2
          else if (roll < 0.90) spriteIdx = 4;  // Candy Orange 1
          else spriteIdx = 5;                   // Candy Orange 2

          // Start dispersed in buoyant rising streams below & around the canvas
          const startX = x + (Math.random() - 0.5) * Math.max(180, width * 0.55);
          const startY = height + 25 + Math.random() * 145;

          particles.push({
            x: startX,
            y: startY,
            vx: (Math.random() - 0.5) * 3.5,
            vy: -(2.5 + Math.random() * 4.5),
            tx: x + (Math.random() - 0.5) * 1.1,
            ty: y + (Math.random() - 0.5) * 1.1,
            spriteIdx,
            radius: width < 420 ? 2.8 + Math.random() * 1.9 : 3.2 + Math.random() * 2.3,
            delay: Math.random() * 0.48,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleFreq: 1.8 + Math.random() * 2.2,
            riseSpeed: 75 + Math.random() * 95,
          });
        }
      }
    }

    // Effervescent ambient micro-bubbles drifting gently upward through the name
    const ambient = [];
    for (let i = 0; i < 24; i++) {
      ambient.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 2.2 + Math.random() * 5.2,
        vy: 14 + Math.random() * 26,
        phase: Math.random() * Math.PI * 2,
        spriteIdx: i % BUBBLE_PALETTE.length,
        alpha: 0.28 + Math.random() * 0.4,
      });
    }

    return { particles, ambient };
  }, []);

  const triggerSplash = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    for (const b of bubblesRef.current) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 11;
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd - 4;
      b.x = b.tx + Math.cos(ang) * (30 + Math.random() * 95);
      b.y = Math.min(rect.height + 90, b.ty + 40 + Math.random() * 110);
      b.delay = Math.random() * 0.36;
    }
    phaseRef.current.startTime = performance.now();
    phaseRef.current.settled = false;
    setFormed(false);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    if (spritesRef.current.length === 0) {
      spritesRef.current = createBubbleSprites();
    }

    let cancelled = false;

    const setup = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Proceed with loaded fonts
      }
      if (cancelled) return;

      const rect = container.getBoundingClientRect();
      const width = Math.max(260, Math.floor(rect.width));
      const height = Math.max(115, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const { particles, ambient } = sampleBubbles(width, height);
      bubblesRef.current = particles;
      ambientBubblesRef.current = ambient;
      phaseRef.current.startTime = performance.now();
      phaseRef.current.settled = false;
      setFormed(false);
    };

    setup();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setup, 180);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [sampleBubbles]);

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

    const render = (now) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const elapsed = (now - phaseRef.current.startTime) / 1000;
      const sprites = spritesRef.current;
      const bubbles = bubblesRef.current;
      const ambient = ambientBubblesRef.current;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle expanding aqua/blue/orange water ripple rings during coalescence
      const rippleAlpha = prefersReduced
        ? 0
        : elapsed < 2.4
          ? Math.sin(Math.min(1, elapsed / 2.4) * Math.PI) * 0.28
          : 0.08;

      if (rippleAlpha > 0.01) {
        const rippleSpecs = [
          { cx: width * 0.22, cy: height * 0.42, col: `rgba(56, 242, 232, ${rippleAlpha})`, phase: 0 },
          { cx: width * 0.52, cy: height * 0.56, col: `rgba(87, 184, 255, ${rippleAlpha * 0.9})`, phase: 1.6 },
          { cx: width * 0.76, cy: height * 0.48, col: `rgba(255, 140, 66, ${rippleAlpha * 0.8})`, phase: 3.1 },
        ];
        for (const rp of rippleSpecs) {
          const cycle = ((now * 0.00045 + rp.phase) % 1);
          const rr = 14 + cycle * 95;
          ctx.beginPath();
          ctx.arc(rp.cx, rp.cy, rr, 0, Math.PI * 2);
          ctx.strokeStyle = rp.col;
          ctx.globalAlpha = 1 - cycle;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // 2. Ambient rising aqua micro-bubbles drifting continuously behind the name
      if (!prefersReduced && sprites.length > 0) {
        for (let i = 0; i < ambient.length; i++) {
          const ab = ambient[i];
          ab.y -= ab.vy * dt;
          if (ab.y < -12) {
            ab.y = height + 12;
            ab.x = Math.random() * width;
          }
          const swayX = ab.x + Math.sin(now * 0.002 + ab.phase) * 8;
          ctx.globalAlpha = ab.alpha;
          const d = ab.r * 2.2;
          ctx.drawImage(sprites[ab.spriteIdx], swayX - d * 0.5, ab.y - d * 0.5, d, d);
        }
        ctx.globalAlpha = 1;
      }

      // 3. Coalescing Glossy Aqua / Candy Blue / Candy Orange Name Bubbles
      const ptr = pointerRef.current;
      let totalSettledDist = 0;

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];

        if (prefersReduced) {
          b.x = b.tx;
          b.y = b.ty;
        } else if (elapsed < 0.35 + b.delay) {
          // Phase 1: Buoyant rising aqua stream with gentle sinusoidal sway
          b.y -= b.riseSpeed * dt;
          b.x += Math.sin(now * 0.004 * b.wobbleFreq + b.wobblePhase) * 28 * dt;
        } else {
          // Phase 2 & 3: Buoyant spring attraction coalescing bubbles into "ANAS LATHEEF"
          const dx = b.tx - b.x;
          const dy = b.ty - b.y;
          b.vx += dx * 0.115;
          b.vy += dy * 0.115;

          // Interactive liquid splash repulsion on cursor hover
          if (ptr.inside) {
            const pdx = b.x - ptr.x;
            const pdy = b.y - ptr.y;
            const distSq = pdx * pdx + pdy * pdy;
            const repelR = 58;
            if (distSq < repelR * repelR && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / repelR) * 5.6;
              b.vx += (pdx / dist) * force;
              b.vy += (pdy / dist) * force;
            }
          }

          b.vx *= 0.77;
          b.vy *= 0.77;
          b.x += b.vx;
          b.y += b.vy;
          totalSettledDist += Math.abs(dx) + Math.abs(dy);
        }

        // Gentle alive buoyant breathing & wobble once settled
        const bobX =
          !prefersReduced && elapsed > 1.8
            ? Math.sin(now * 0.0028 * b.wobbleFreq + b.wobblePhase) * 0.75
            : 0;
        const bobY =
          !prefersReduced && elapsed > 1.8
            ? Math.cos(now * 0.0024 * b.wobbleFreq + b.wobblePhase) * 0.85
            : 0;

        const breathe = 0.92 + 0.1 * Math.sin(now * 0.0038 + b.wobblePhase);
        const drawDiam = b.radius * 2.55 * breathe;
        const sprite = sprites[b.spriteIdx];
        if (sprite) {
          ctx.drawImage(
            sprite,
            b.x + bobX - drawDiam * 0.5,
            b.y + bobY - drawDiam * 0.5,
            drawDiam,
            drawDiam
          );
        }
      }

      if (
        !phaseRef.current.settled &&
        (prefersReduced ||
          (elapsed > 1.5 && bubbles.length > 0 && totalSettledDist / bubbles.length < 3.8))
      ) {
        phaseRef.current.settled = true;
        setFormed(true);
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active]);

  const handlePointerMove = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.inside = true;
  };

  const handlePointerLeave = () => {
    pointerRef.current.inside = false;
  };

  return (
    <div className="relative w-full max-w-[540px] select-none">
      {/* Accessible heading for screen readers & SEO */}
      <h1 className="sr-only">Anas Latheef</h1>

      {/* Interactive Aqua Bubble Coalescence Canvas */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={triggerSplash}
        title="Click to splash and re-form aqua bubbles"
        className="relative w-full h-[128px] sm:h-[158px] md:h-[180px] pointer-events-auto cursor-pointer group"
      >
        {/* Soft Aqua + Candy Blue + Candy Orange ambient glow behind coalesced bubbles */}
        <div
          className={`pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-full bg-gradient-to-r from-candy-mint/22 via-candy-sky/18 to-candy-tangerine/16 blur-3xl transition-opacity duration-1000 ${
            formed ? 'opacity-100' : 'opacity-45'
          }`}
        />

        <canvas ref={canvasRef} className="relative z-10 block w-full h-full" />
      </div>

      {/* Subtle interactive badge to replay aqua bubble coalescence */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerSplash();
        }}
        className={`mt-2 mb-1 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-candy-mint/85 hover:text-candy-sky transition-opacity duration-500 ${
          formed ? 'opacity-95' : 'opacity-45'
        }`}
      >
        <Sparkles className="w-3 h-3 text-candy-tangerine" />
        <span>Aqua Bubble Synthesis · Click Name to Splash</span>
      </button>
    </div>
  );
};

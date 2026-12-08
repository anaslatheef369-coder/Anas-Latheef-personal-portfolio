import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Atom } from 'lucide-react';

const CANDY_ATOM_COLORS = [
  { r: 255, g: 247, b: 204 }, // Sugar Pearl Gold
  { r: 255, g: 210, b: 76 },  // Candy Golden (weighted higher)
  { r: 255, g: 210, b: 76 },  // Candy Golden
  { r: 255, g: 162, b: 72 },  // Candy Tangerine
  { r: 255, g: 92, b: 141 },  // Candy Strawberry
  { r: 56, g: 242, b: 214 },  // Candy Mint
];

export const AtomicNameReveal = ({ active = true }) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const atomsRef = useRef([]);
  const phaseRef = useRef({ startTime: 0, settled: false, burstCount: 0 });
  const pointerRef = useRef({ x: -9999, y: -9999, inside: false });
  const rafRef = useRef(0);
  const [formed, setFormed] = useState(false);

  const sampleAtoms = useCallback((width, height) => {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(width));
    off.height = Math.max(1, Math.floor(height));
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return [];

    octx.clearRect(0, 0, off.width, off.height);

    // Responsive bold editorial typography scaled precisely to container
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
    // Adaptive grid step so total atom count stays crisp & fast (~650-950 atoms)
    const step = width < 380 ? 3 : width < 520 ? 4 : 4;
    const cx = width * 0.44;
    const cy = height * 0.52;
    const particles = [];

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        const alpha = img[(y * off.width + x) * 4 + 3];
        if (alpha > 118) {
          const angle = Math.random() * Math.PI * 2;
          const orbitR = 95 + Math.random() * Math.max(width * 0.52, 220);
          const colorIdx =
            Math.random() < 0.55
              ? Math.floor(Math.random() * 3) // Candy gold/pearl bias for crisp name legibility
              : Math.floor(Math.random() * CANDY_ATOM_COLORS.length);
          const col = CANDY_ATOM_COLORS[colorIdx];
          const delay = Math.random() * 0.45;
          const tilt = (Math.random() - 0.5) * 0.65;

          particles.push({
            // Current position starts swirling in atomic orbital shell
            x: cx + Math.cos(angle) * orbitR,
            y: cy + Math.sin(angle) * orbitR * (0.48 + Math.abs(tilt)),
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            // Target letter pixel position
            tx: x,
            ty: y,
            // Orbital start params for dramatic spiral-in phase
            orbitAngle: angle,
            orbitSpeed: (Math.random() < 0.5 ? 1 : -1) * (1.8 + Math.random() * 2.4),
            orbitR,
            orbitSquash: 0.45 + Math.random() * 0.38,
            delay,
            size: width < 420 ? 1.55 + Math.random() * 1.15 : 1.75 + Math.random() * 1.35,
            col,
            shimmerOffset: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    return particles;
  }, []);

  const triggerScatter = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width * 0.44;
    const cy = rect.height * 0.52;

    for (const a of atomsRef.current) {
      const ang = Math.random() * Math.PI * 2;
      const r = 110 + Math.random() * Math.max(rect.width * 0.52, 220);
      a.orbitAngle = ang;
      a.orbitR = r;
      a.x = cx + Math.cos(ang) * r;
      a.y = cy + Math.sin(ang) * r * a.orbitSquash;
      a.vx = Math.cos(ang) * 5.5;
      a.vy = Math.sin(ang) * 5.5;
      a.delay = Math.random() * 0.38;
    }
    phaseRef.current.startTime = performance.now();
    phaseRef.current.settled = false;
    phaseRef.current.burstCount += 1;
    setFormed(false);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let cancelled = false;
    let width = 0;
    let height = 0;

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
      width = Math.max(260, Math.floor(rect.width));
      height = Math.max(115, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      atomsRef.current = sampleAtoms(width, height);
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
  }, [sampleAtoms]);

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
      const cx = width * 0.42;
      const cy = height * 0.52;
      const elapsed = (now - phaseRef.current.startTime) / 1000;
      const atoms = atomsRef.current;

      ctx.clearRect(0, 0, width, height);

      // 1. Background Bohr Atomic Electron Orbital Ellipses (subtle, fading gracefully once formed)
      const orbitOpacity = prefersReduced
        ? 0.14
        : elapsed < 1.9
          ? 0.42
          : Math.max(0.14, 0.42 - (elapsed - 1.9) * 0.22);

      const rx = Math.min(width * 0.46, 230);
      const ry = Math.min(height * 0.42, 68);
      const ringSpecs = [
        { tilt: -0.26, color: `rgba(255, 210, 76, ${orbitOpacity})`, speed: 1.5, dot: '#FFF0A6' },
        { tilt: 0.28, color: `rgba(255, 92, 141, ${orbitOpacity * 0.85})`, speed: -1.9, dot: '#FF85A9' },
        { tilt: 0.02, color: `rgba(56, 242, 214, ${orbitOpacity * 0.72})`, speed: 1.15, dot: '#38F2D6' },
      ];

      for (let i = 0; i < ringSpecs.length; i++) {
        const rs = ringSpecs[i];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rs.tilt + now * 0.00008 * (i % 2 === 0 ? 1 : -1));
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = rs.color;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Orbiting glowing electron on each Bohr shell
        const ea = now * 0.0014 * rs.speed + i * 2.1;
        const ex = Math.cos(ea) * rx;
        const ey = Math.sin(ea) * ry;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = rs.dot;
        ctx.shadowColor = rs.dot;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }

      // 2. Quantum Energy Filaments linking coalescing atoms (peak visibility during coalescence!)
      const linkAlpha = prefersReduced
        ? 0
        : elapsed < 2.25
          ? Math.sin(Math.min(1, elapsed / 2.25) * Math.PI) * 0.34
          : 0;

      if (linkAlpha > 0.02 && atoms.length > 0) {
        ctx.lineWidth = 0.75;
        ctx.strokeStyle = `rgba(255, 210, 76, ${linkAlpha.toFixed(3)})`;
        ctx.beginPath();
        const stride = Math.max(2, Math.floor(atoms.length / 110));
        for (let i = 0; i < atoms.length - stride; i += stride) {
          const a = atoms[i];
          const b = atoms[i + stride];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 2400 && d2 > 64) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
        }
        ctx.stroke();
      }

      // 3. Update & Draw Atomic Particles
      const ptr = pointerRef.current;
      let totalSettledDist = 0;

      for (let i = 0; i < atoms.length; i++) {
        const a = atoms[i];

        if (prefersReduced) {
          a.x = a.tx;
          a.y = a.ty;
        } else if (elapsed < 0.55 + a.delay) {
          // Phase 1: Swirling quantum orbital cloud around the nucleus center
          a.orbitAngle += a.orbitSpeed * dt;
          const shrink = Math.max(0.7, 1 - elapsed * 0.25);
          const ox = cx + Math.cos(a.orbitAngle) * a.orbitR * shrink;
          const oy = cy + Math.sin(a.orbitAngle) * a.orbitR * a.orbitSquash * shrink;
          a.x += (ox - a.x) * 0.16;
          a.y += (oy - a.y) * 0.16;
        } else {
          // Phase 2 & 3: Magnetic spring attraction locking atoms into "ANAS LATHEEF"
          const dx = a.tx - a.x;
          const dy = a.ty - a.y;
          a.vx += dx * 0.125;
          a.vy += dy * 0.125;

          // Interactive cursor quantum excitation when pointer passes over the name
          if (ptr.inside) {
            const pdx = a.x - ptr.x;
            const pdy = a.y - ptr.y;
            const distSq = pdx * pdx + pdy * pdy;
            const repelR = 54;
            if (distSq < repelR * repelR && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / repelR) * 5.2;
              a.vx += (pdx / dist) * force;
              a.vy += (pdy / dist) * force;
            }
          }

          // Smooth damping
          a.vx *= 0.76;
          a.vy *= 0.76;
          a.x += a.vx;
          a.y += a.vy;

          // Tiny alive atomic thermal vibration once locked
          const jitter = elapsed > 2.2 ? Math.sin(now * 0.004 + a.shimmerOffset) * 0.28 : 0;
          a.drawX = a.x + jitter;
          a.drawY = a.y + Math.cos(now * 0.0035 + a.shimmerOffset) * (elapsed > 2.2 ? 0.22 : 0);
          totalSettledDist += Math.abs(dx) + Math.abs(dy);
        }

        const px = a.drawX ?? a.x;
        const py = a.drawY ?? a.y;
        const pulse = 0.84 + 0.16 * Math.sin(now * 0.005 + a.shimmerOffset);
        const radius = a.size * pulse;
        const { r, g, b } = a.col;

        // Soft atomic electron halo on larger/faster atoms
        if (elapsed < 2.2 || i % 5 === 0) {
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.22)`;
          ctx.beginPath();
          ctx.arc(px, py, radius * 2.25, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp luminous atomic core
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.96)`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!phaseRef.current.settled && (prefersReduced || (elapsed > 1.7 && atoms.length > 0 && totalSettledDist / atoms.length < 3.5))) {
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

      {/* Interactive Atomic Coalescence Canvas */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={triggerScatter}
        title="Click to re-coalesce atoms"
        className="relative w-full h-[128px] sm:h-[158px] md:h-[180px] pointer-events-auto cursor-pointer group"
      >
        {/* Subtle Candy-Gold ambient nuclear bloom behind coalesced name */}
        <div
          className={`pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-full bg-gradient-to-r from-candy-gold/18 via-candy-tangerine/12 to-candy-strawberry/10 blur-3xl transition-opacity duration-1000 ${
            formed ? 'opacity-100' : 'opacity-45'
          }`}
        />

        <canvas ref={canvasRef} className="relative z-10 block w-full h-full" />
      </div>

      {/* Subtle interactive badge to replay atomic assembly (cleanly spaced below canvas) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerScatter();
        }}
        className={`mt-2 mb-1 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-candy-gold/80 hover:text-candy-goldLight transition-opacity duration-500 ${
          formed ? 'opacity-95' : 'opacity-45'
        }`}
      >
        <Atom className="w-3 h-3 text-candy-gold animate-spin-slow" />
        <span>Atomic Synthesis · Click Name to Re-Assemble</span>
      </button>
    </div>
  );
};

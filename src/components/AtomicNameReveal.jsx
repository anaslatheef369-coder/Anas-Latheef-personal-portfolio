import React, { useEffect, useRef, useCallback } from 'react';

// ============================================================================
// TEMRYSH.COM-INSPIRED SMOOTH 3D GLOWING GLASS BUBBLE CLUSTER + CRISP NAME
// - 175 smooth 3D frosted/glass spheres sorted back-to-front by Z
// - Luminous glowing core (pure white -> aqua -> candy blue -> candy orange rim)
// - Dynamic cursor point-light lighting both the 3D glass spheres AND the razor-sharp text!
// - Zero rough dotted letters: "Anas Latheef" renders in crisp, high-contrast vector typography
// ============================================================================

function buildSphereCluster(count = 175) {
  const spheres = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    // Fibonacci volumetric shell distribution (dense glowing core + soft outer halo shells)
    const layer = Math.pow((i + 0.5) / count, 0.42); // 0 = inner core, 1 = outer surface
    const y = 1 - (i / (count - 1)) * 2;
    const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;

    const shellR = 0.22 + layer * 0.92;
    const tx = Math.cos(theta) * rAtY * shellR;
    const ty = y * shellR;
    const tz = Math.sin(theta) * rAtY * shellR;

    // Start loosely dispersed ("Starting in the noise") then pack smoothly into the glowing core ("Finding the core")
    const scatter = 1.9 + Math.random() * 1.65;
    const sx = tx * scatter + (Math.random() - 0.5) * 1.1;
    const sy = ty * scatter + (Math.random() - 0.5) * 0.9;
    const sz = tz * scatter + (Math.random() - 0.5) * 1.1;

    // Assign subtle candy tint variation per sphere: Aqua, Candy Blue, and Candy Orange accents
    const tintRoll = Math.random();
    const tint = tintRoll < 0.46 ? 'aqua' : tintRoll < 0.78 ? 'blue' : 'orange';

    spheres.push({
      x: sx,
      y: sy,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      tx,
      ty,
      tz,
      layer,
      tint,
      // Smooth varied glassy sphere sizes like temrysh.com (big lush spheres, never tiny rough dots!)
      radius: 0.115 + (1 - layer * 0.35) * 0.085 + Math.random() * 0.045,
      phase: Math.random() * Math.PI * 2,
      speed: 0.55 + Math.random() * 0.75,
    });
  }
  return spheres;
}

export const AtomicNameReveal = ({ active = true }) => {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const nameRef = useRef(null);
  const spheresRef = useRef([]);
  const pointerRef = useRef({ x: 0.52, y: 0.48, active: false, localX: 0, localY: 0 });
  const rafRef = useRef(0);
  const startRef = useRef(0);

  const triggerReform = useCallback(() => {
    for (const s of spheresRef.current) {
      const ang = Math.random() * Math.PI * 2;
      const push = 1.6 + Math.random() * 1.5;
      s.x = s.tx * push + Math.cos(ang) * 0.45;
      s.y = s.ty * push + Math.sin(ang) * 0.45;
      s.z = s.tz * push + (Math.random() - 0.5) * 0.7;
      s.vx = 0;
      s.vy = 0;
      s.vz = 0;
    }
    startRef.current = performance.now();
  }, []);

  // Track global pointer gently so both the 3D glass bubbles AND [data-lit] typography catch cursor light
  useEffect(() => {
    if (!active) return;

    const onPointerMove = (e) => {
      const wrap = wrapperRef.current;
      const nameEl = nameRef.current;
      if (wrap) {
        const r = wrap.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width);
        const ny = (e.clientY - r.top) / Math.max(1, r.height);
        pointerRef.current.x = Math.max(-0.4, Math.min(1.4, nx));
        pointerRef.current.y = Math.max(-0.4, Math.min(1.4, ny));
        pointerRef.current.active = true;
      }
      if (nameEl) {
        const nr = nameEl.getBoundingClientRect();
        const lx = e.clientX - nr.left;
        const ly = e.clientY - nr.top;
        nameEl.style.setProperty('--mx', `${lx.toFixed(1)}px`);
        nameEl.style.setProperty('--my', `${ly.toFixed(1)}px`);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [active]);

  // Smooth 3D Depth-Sorted Glass Sphere Cluster Render Loop (temrysh.com look in Aqua + Candy Blue + Candy Orange)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (spheresRef.current.length === 0) {
      spheresRef.current = buildSphereCluster(175);
      startRef.current = performance.now();
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (!active) {
      return () => window.removeEventListener('resize', resize);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return () => window.removeEventListener('resize', resize);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Reusable projection array (zero GC pressure)
    const projected = spheresRef.current.map(() => ({
      sx: 0,
      sy: 0,
      sr: 0,
      depth: 0,
      coreDist: 0,
      lightHit: 0,
      tint: 'aqua',
      layer: 0,
    }));

    let lastTs = performance.now();

    const draw = (now) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const cx = w * 0.56;
      const cy = h * 0.50;
      const scale = Math.min(w, h) * 0.34;

      ctx.clearRect(0, 0, w, h);

      const t = now * 0.001;
      const rotY = prefersReduced ? 0.3 : t * 0.22;
      const rotX = prefersReduced ? 0.15 : Math.sin(t * 0.32) * 0.18;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Dynamic cursor light position in cluster space (defaults softly inside core when pointer hasn't moved)
      const ptr = pointerRef.current;
      const lightX = ptr.active ? (ptr.x - 0.56) * 2.1 : Math.sin(t * 0.7) * 0.25;
      const lightY = ptr.active ? (ptr.y - 0.50) * 1.9 : Math.cos(t * 0.6) * 0.2;
      const lightZ = 0.72;

      // 1. Soft Subsurface Incandescent Core Glow behind the cluster (Candy Orange + Aqua Halo)
      const coreGlowR = scale * 1.55;
      const bgGlow = ctx.createRadialGradient(
        cx + lightX * scale * 0.28,
        cy + lightY * scale * 0.28,
        scale * 0.08,
        cx,
        cy,
        coreGlowR
      );
      bgGlow.addColorStop(0, 'rgba(255, 244, 224, 0.34)');
      bgGlow.addColorStop(0.28, 'rgba(88, 255, 245, 0.22)');
      bgGlow.addColorStop(0.58, 'rgba(87, 184, 255, 0.14)');
      bgGlow.addColorStop(0.82, 'rgba(255, 140, 66, 0.07)');
      bgGlow.addColorStop(1, 'rgba(7, 5, 14, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, coreGlowR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Subtle temrysh.com floor water-ripple reflection beneath the floating bubble cluster
      const floorY = cy + scale * 1.24;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const cyc = ((t * 0.26 + rIdx * 0.33) % 1);
        const rx = scale * (0.28 + cyc * 0.92);
        const ry = rx * 0.2;
        ctx.beginPath();
        ctx.ellipse(cx, floorY, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(120, 232, 255, ${((1 - cyc) * 0.2).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3. Step smooth spring physics + project 3D coordinates
      const spheres = spheresRef.current;
      const fov = 3.9;

      for (let i = 0; i < spheres.length; i++) {
        const s = spheres[i];
        if (prefersReduced) {
          s.x = s.tx;
          s.y = s.ty;
          s.z = s.tz;
        } else {
          // Organic gentle breathing displacement on target core position
          const breath = 1 + Math.sin(t * s.speed + s.phase) * 0.055;
          const gx = s.tx * breath;
          const gy = s.ty * breath;
          const gz = s.tz * breath;

          s.vx += (gx - s.x) * 3.8 * dt;
          s.vy += (gy - s.y) * 3.8 * dt;
          s.vz += (gz - s.z) * 3.8 * dt;
          const damp = Math.exp(-3.6 * dt);
          s.vx *= damp;
          s.vy *= damp;
          s.vz *= damp;
          s.x += s.vx * dt * 2.1;
          s.y += s.vy * dt * 2.1;
          s.z += s.vz * dt * 2.1;
        }

        // Rotate sphere in 3D space
        const x1 = s.x * cosY - s.z * sinY;
        const z1 = s.x * sinY + s.z * cosY;
        const y2 = s.y * cosX - z1 * sinX;
        const z2 = s.y * sinX + z1 * cosX;

        const persp = fov / (fov - z2);
        const sx = cx + x1 * scale * persp;
        const sy = cy + y2 * scale * persp;
        const sr = Math.max(2.5, s.radius * scale * persp);

        const coreDist = Math.hypot(x1, y2, z2);
        const lDist = Math.hypot(x1 - lightX, y2 - lightY, z2 - lightZ);
        const lightHit = Math.max(0, 1 - lDist / 1.85);

        const p = projected[i];
        p.sx = sx;
        p.sy = sy;
        p.sr = sr;
        p.depth = z2;
        p.coreDist = coreDist;
        p.lightHit = lightHit;
        p.tint = s.tint;
        p.layer = s.layer;
      }

      // Painter's algorithm: sort back-to-front so overlapping spheres look smoothly volumetric!
      projected.sort((a, b) => a.depth - b.depth);

      // 4. Render each smooth frosted/glass 3D sphere (temrysh.com subsurface + thin-film iridescence)
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const r = p.sr;
        // Core proximity drives incandescent warmth (temrysh "02 Core" glow!) + cursor light drives rim highlight
        const coreHeat = Math.max(0, 1 - p.coreDist * 0.92);
        const illum = Math.min(1, coreHeat * 0.95 + p.lightHit * 0.72);

        // Specular highlight offset toward the glowing core / cursor light
        const hx = p.sx - r * 0.28 + (lightX * 0.16) * r;
        const hy = p.sy - r * 0.30 + (lightY * 0.16) * r;

        const grad = ctx.createRadialGradient(hx, hy, r * 0.06, p.sx, p.sy, r);

        if (illum > 0.62) {
          // Inner luminous core spheres: pure incandescent white -> aqua -> warm candy orange/peach glow!
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
          grad.addColorStop(0.38, p.tint === 'orange' ? 'rgba(255, 206, 152, 0.94)' : 'rgba(182, 255, 250, 0.95)');
          grad.addColorStop(0.75, p.tint === 'orange' ? 'rgba(255, 148, 76, 0.88)' : 'rgba(87, 198, 255, 0.88)');
          grad.addColorStop(1, 'rgba(56, 145, 235, 0.42)');
        } else if (illum > 0.28) {
          // Mid-layer aqua & candy-blue frosted glass spheres with warm candy-orange thin-film sheen
          const midBright = p.tint === 'orange'
            ? 'rgba(255, 184, 122, 0.85)'
            : p.tint === 'aqua'
              ? 'rgba(130, 252, 245, 0.86)'
              : 'rgba(132, 206, 255, 0.86)';
          const midBody = p.tint === 'orange'
            ? 'rgba(255, 134, 62, 0.66)'
            : p.tint === 'aqua'
              ? 'rgba(42, 198, 214, 0.68)'
              : 'rgba(58, 142, 238, 0.68)';

          grad.addColorStop(0, midBright);
          grad.addColorStop(0.55, midBody);
          grad.addColorStop(0.88, 'rgba(22, 52, 118, 0.72)');
          grad.addColorStop(1, 'rgba(12, 22, 56, 0.45)');
        } else {
          // Outer shadowed dark-navy obsidian glass spheres (so they blend silkily into space like temrysh.com!)
          grad.addColorStop(0, p.tint === 'orange' ? 'rgba(255, 152, 88, 0.42)' : 'rgba(104, 214, 255, 0.42)');
          grad.addColorStop(0.45, 'rgba(24, 52, 112, 0.54)');
          grad.addColorStop(0.85, 'rgba(12, 20, 50, 0.70)');
          grad.addColorStop(1, 'rgba(7, 10, 26, 0.25)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Delicate thin-film Fresnel specular rim on front-lit spheres
        if (illum > 0.22 && r > 6) {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r - 0.5, 0, Math.PI * 2);
          ctx.strokeStyle =
            p.tint === 'orange'
              ? `rgba(255, 178, 112, ${(illum * 0.48).toFixed(3)})`
              : `rgba(164, 244, 255, ${(illum * 0.52).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <div ref={wrapperRef} className="relative w-full max-w-[660px] select-none">
      {/* Smooth temrysh.com 3D Frosted/Glass Aqua + Candy Blue + Candy Orange Bubble Cluster */}
      <div
        onClick={triggerReform}
        title="Click to ripple bubbles"
        className="pointer-events-auto cursor-pointer absolute -top-24 sm:-top-28 left-[16%] sm:left-[26%] w-[280px] h-[250px] sm:w-[370px] sm:h-[320px] z-0"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Razor-Sharp, Ultra-Visible Cursor-Lit Name Display (temrysh.com [data-lit] typography) */}
      <div className="relative z-10 pointer-events-none pt-14 sm:pt-16">
        <h1
          ref={nameRef}
          className="temrysh-lit-name font-display font-semibold tracking-[-0.04em] leading-[0.88] text-[clamp(56px,8.2vw,118px)]"
        >
          <span className="block temrysh-reveal-1">Anas</span>
          <span className="block temrysh-reveal-2">Latheef</span>
        </h1>
      </div>
    </div>
  );
};

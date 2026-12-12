import React, { useEffect, useRef, useState } from 'react';

// Exact kyh.io beveled pointer SVG arrow, gilded in signature Candy Golden gradient
const KYH_GOLD_CURSOR_URI =
  'url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2222%22%20height%3D%2228%22%20viewBox%3D%22-1%20-1%2020%2026%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFF3AE%22%2F%3E%3Cstop%20offset%3D%220.52%22%20stop-color%3D%22%23FFD24C%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F59E0B%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M2.717%202.22918L15.9831%2015.8743C16.5994%2016.5083%2016.1503%2017.5714%2015.2661%2017.5714H9.35976C8.59988%2017.5714%207.86831%2017.8598%207.3128%2018.3783L2.68232%2022.7C2.0431%2023.2966%201%2022.8434%201%2021.969V2.92626C1%202.02855%202.09122%201.58553%202.717%202.22918Z%22%20fill%3D%22url(%23g)%22%20stroke%3D%22%23FFF8D6%22%20stroke-width%3D%221.35%22%2F%3E%3C%2Fsvg%3E") 2 2, auto';

const KYH_POINTER_CURSOR_URI =
  'url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2222%22%20height%3D%2228%22%20viewBox%3D%22-1%20-1%2020%2026%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22p%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFF3AE%22%2F%3E%3Cstop%20offset%3D%220.45%22%20stop-color%3D%22%23FFD24C%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23FF5C8D%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M2.717%202.22918L15.9831%2015.8743C16.5994%2016.5083%2016.1503%2017.5714%2015.2661%2017.5714H9.35976C8.59988%2017.5714%207.86831%2017.8598%207.3128%2018.3783L2.68232%2022.7C2.0431%2023.2966%201%2022.8434%201%2021.969V2.92626C1%202.02855%202.09122%201.58553%202.717%202.22918Z%22%20fill%3D%22url(%23p)%22%20stroke%3D%22%23FFFFFF%22%20stroke-width%3D%221.45%22%2F%3E%3C%2Fsvg%3E") 2 2, pointer';

const CONFETTI_COLORS = ['#FFD24C', '#FFF0A6', '#FF8C42', '#FF5C8D', '#38F2D6', '#9B87FF'];
const ANTARCTIC_ICE_COLORS = ['#E8FFFF', '#7CFFF9', '#57B8FF', '#BCEBFF', '#FFFFFF'];

const SLIDE_QUIPS = ['Wheee!', 'Belly slide!', 'Warp slide!'];
const ANTARCTIC_SLIDE_QUIPS = ['Ice slide! ❄️', 'Glacier glide!', 'Wheee! 🧊'];
const POKE_QUIPS = ['Squawk!', 'Candy gold!', 'To orbit!'];
const ANTARCTIC_POKE_QUIPS = ['Brrr! ❄️', 'Antarctica! 🧊', 'Aurora time! ✨'];
const PET_QUIPS = ['♥', '*happy flap*', '✨'];
const JUMP_QUIPS = ['!', 'eep!', '✦'];

function createVerletChain(count, segLen, startX, startY) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    pts.push({
      x: startX - i * segLen,
      y: startY + i * 2,
      ox: startX - i * segLen,
      oy: startY + i * 2,
    });
  }
  return pts;
}

function stepVerletChain(pts, anchorX, anchorY, segLen, dt, gravity = 280, drag = 0.03) {
  pts[0].x = anchorX;
  pts[0].y = anchorY;
  const dt2 = dt * dt;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const vx = (p.x - p.ox) * (1 - drag);
    const vy = (p.y - p.oy) * (1 - drag);
    p.ox = p.x;
    p.oy = p.y;
    p.x += vx;
    p.y += vy + gravity * dt2;
  }
  for (let iter = 0; iter < 4; iter++) {
    pts[0].x = anchorX;
    pts[0].y = anchorY;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = (d - segLen) / d;
      if (i === 1) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else {
        a.x += dx * diff * 0.35;
        a.y += dy * diff * 0.35;
        b.x -= dx * diff * 0.65;
        b.y -= dy * diff * 0.65;
      }
    }
  }
}

function chainToPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function createSnowflakes(count = 54) {
  const flakes = [];
  for (let i = 0; i < count; i++) {
    flakes.push({
      x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1440),
      y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 900),
      r: 1.4 + Math.random() * 2.8,
      vy: 28 + Math.random() * 52,
      vx: -12 + Math.random() * 24,
      swayPhase: Math.random() * Math.PI * 2,
      crystal: i % 4 === 0,
      alpha: 0.4 + Math.random() * 0.55,
    });
  }
  return flakes;
}

export const CustomCursor = ({ companionMode = 'penguin', suppressCompanion = false }) => {
  const [enabled] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return (
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  });
  const [bubble, setBubble] = useState(null); // { text, key }
  const [chatText, setChatText] = useState('');
  const [antarcticActive, setAntarcticActive] = useState(false);

  // Direct DOM refs — ZERO React re-renders on pointermove!
  const companionGroupRef = useRef(null);
  const bodyGroupRef = useRef(null);
  const leftFootRef = useRef(null);
  const rightFootRef = useRef(null);
  const leftWingRef = useRef(null);
  const rightWingRef = useRef(null);
  const pupilsRef = useRef(null);
  const eyelidsRef = useRef(null);
  const scarfTail1Ref = useRef(null);
  const scarfTail2Ref = useRef(null);
  const ghostTailRef = useRef(null);
  const bubblePosRef = useRef(null);
  const chatPosRef = useRef(null);
  const burstCanvasRef = useRef(null);

  const companionModeRef = useRef(companionMode);
  const suppressRef = useRef(suppressCompanion);
  const antarcticRef = useRef(false);

  useEffect(() => {
    companionModeRef.current = companionMode;
  }, [companionMode]);

  useEffect(() => {
    suppressRef.current = suppressCompanion;
  }, [suppressCompanion]);

  useEffect(() => {
    antarcticRef.current = antarcticActive;
  }, [antarcticActive]);

  const particlesRef = useRef([]);
  const snowFlakesRef = useRef([]);
  const snowAlphaRef = useRef(0);
  const bubbleTimerRef = useRef(0);
  const chatTimerRef = useRef(0);

  // Periodic "sometimes" Antarctic Theme cycle for the Penguin!
  useEffect(() => {
    if (!enabled) return;

    if (companionMode === 'antarctic') {
      const id = window.setTimeout(() => setAntarcticActive(true), 0);
      return () => window.clearTimeout(id);
    }

    if (companionMode !== 'penguin') {
      const id = window.setTimeout(() => setAntarcticActive(false), 0);
      return () => window.clearTimeout(id);
    }

    // Automatically drift into Antarctic theme sometimes: first visit at ~11s, then every ~26s for ~13s
    let activeTimer = 0;
    let endTimer = 0;
    let cancelled = false;

    const scheduleNext = (delayMs) => {
      activeTimer = window.setTimeout(() => {
        if (cancelled) return;
        setAntarcticActive(true);
        setBubble({ text: 'Antarctica! ❄️', key: performance.now() });
        window.clearTimeout(bubbleTimerRef.current);
        bubbleTimerRef.current = window.setTimeout(() => setBubble(null), 2000);

        endTimer = window.setTimeout(() => {
          if (cancelled) return;
          setAntarcticActive(false);
          scheduleNext(24000 + Math.random() * 12000);
        }, 13000);
      }, delayMs);
    };

    scheduleNext(11000);

    return () => {
      cancelled = true;
      window.clearTimeout(activeTimer);
      window.clearTimeout(endTimer);
    };
  }, [enabled, companionMode]);

  // Apply gilded kyh.io SVG CSS cursor (zero latency)
  useEffect(() => {
    const isFine = window.matchMedia('(pointer: fine)').matches;
    if (!isFine) return;

    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-kyh-cursor', 'true');
    styleEl.textContent = `
      html, body { cursor: ${KYH_GOLD_CURSOR_URI}; }
      a, button, summary, [role="button"], .cursor-pointer { cursor: ${KYH_POINTER_CURSOR_URI} !important; }
    `;
    document.head.appendChild(styleEl);

    return () => {
      styleEl.remove();
    };
  }, []);

  // kyh.io Local Cursor-Attached Live Typing Bubble
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape' || e.key === 'Enter') {
        setChatText('');
        window.clearTimeout(chatTimerRef.current);
        return;
      }
      if (e.key === 'Backspace') {
        setChatText((prev) => prev.slice(0, -1));
      } else if (
        (e.key.length === 1 && !/^\s$/.test(e.key)) ||
        (e.key === ' ' && chatPosRef.current?.dataset.hasText === '1')
      ) {
        if (e.key === ' ') e.preventDefault();
        setChatText((prev) => (prev + e.key).slice(-42));
      } else {
        return;
      }

      window.clearTimeout(chatTimerRef.current);
      chatTimerRef.current = window.setTimeout(() => setChatText(''), 3600);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(chatTimerRef.current);
    };
  }, [enabled]);

  // Main requestAnimationFrame Steering, Verlet Scarf, Antarctic Snowfall, Ice Trail & Confetti Loop
  useEffect(() => {
    if (!enabled) return;

    if (snowFlakesRef.current.length === 0) {
      snowFlakesRef.current = createSnowflakes(54);
    }

    const showBubble = (text, duration = 1500) => {
      setBubble({ text, key: performance.now() });
      window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => setBubble(null), duration);
    };

    const spawnBurst = (x, y, count = 16, icy = false) => {
      const palette = icy ? ANTARCTIC_ICE_COLORS : CONFETTI_COLORS;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = (icy ? 65 : 95) + Math.random() * 175;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (icy ? 40 : 60),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          size: 3 + Math.random() * 4.2,
          isSequin: icy || i % 3 === 0,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
        });
      }
    };

    const st = {
      hasPointer: false,
      mx: window.innerWidth * 0.5,
      my: window.innerHeight * 0.5,
      prevMx: window.innerWidth * 0.5,
      prevMy: window.innerHeight * 0.5,
      mouseSpeed: 0,
      backX: -1,
      backY: 0,
      x: window.innerWidth * 0.5 - 70,
      y: window.innerHeight * 0.5 + 48,
      vx: 0,
      vy: 0,
      facing: 1,
      gait: 0,
      phase: 'walk',
      phaseTimer: 0,
      fastTimer: 0,
      farTimer: 0,
      petTimer: 0,
      idleTimer: 0,
      jumpLift: 0,
      blinkTimer: 2.5,
      isBlinking: false,
      slidePitch: 0,
      iceTrailAccum: 0,
    };

    const tail1 = createVerletChain(6, 7.5, st.x, st.y);
    const tail2 = createVerletChain(5, 6.5, st.x, st.y);

    const onPointerMove = (e) => {
      if (!st.hasPointer) {
        st.hasPointer = true;
        st.x = e.clientX - 64;
        st.y = e.clientY + 42;
        for (let i = 0; i < tail1.length; i++) {
          tail1[i].x = tail1[i].ox = st.x - i * 7;
          tail1[i].y = tail1[i].oy = st.y - 16;
        }
        for (let i = 0; i < tail2.length; i++) {
          tail2[i].x = tail2[i].ox = st.x - i * 6;
          tail2[i].y = tail2[i].oy = st.y - 14;
        }
      }
      st.mx = e.clientX;
      st.my = e.clientY;
      st.idleTimer = 0;
      if (st.phase === 'doze') {
        st.phase = 'walk';
      }
      if (chatPosRef.current) {
        chatPosRef.current.style.transform = `translate3d(${(e.clientX + 10).toFixed(1)}px, ${(e.clientY + 14).toFixed(1)}px, 0)`;
      }
    };

    const onPointerDown = (e) => {
      st.mx = e.clientX;
      st.my = e.clientY;
      st.idleTimer = 0;

      if (suppressRef.current) return;

      const isIce = antarcticRef.current;
      spawnBurst(e.clientX, e.clientY, 14, isIce);

      if (companionModeRef.current === 'off' || !st.hasPointer) return;

      const hitX = Math.abs(e.clientX - st.x) < 28;
      const hitY = e.clientY >= st.y - 54 && e.clientY <= st.y + 12;
      if (hitX && hitY) {
        st.phase = 'flap';
        st.phaseTimer = 0.95;
        // Poking the penguin can playfully summon an instant Antarctic moment!
        if (companionModeRef.current === 'penguin' && !antarcticRef.current) {
          setAntarcticActive(true);
          showBubble('Antarctica! ❄️', 1600);
          spawnBurst(st.x, st.y - 24, 24, true);
        } else {
          const quips = isIce ? ANTARCTIC_POKE_QUIPS : POKE_QUIPS;
          showBubble(quips[Math.floor(Math.random() * quips.length)], 1400);
          spawnBurst(st.x, st.y - 24, 24, isIce);
        }
      } else if (st.phase !== 'slide') {
        st.phase = 'jump';
        st.phaseTimer = 0.65;
        if (Math.random() < 0.55) {
          showBubble(isIce ? '❄️' : JUMP_QUIPS[Math.floor(Math.random() * JUMP_QUIPS.length)], 950);
        }
      }
    };

    const resizeCanvas = () => {
      const c = burstCanvasRef.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.floor(window.innerWidth * dpr);
      c.height = Math.floor(window.innerHeight * dpr);
      c.style.width = `${window.innerWidth}px`;
      c.style.height = `${window.innerHeight}px`;
      const ctx = c.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
    window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    window.addEventListener('resize', resizeCanvas, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      const mode = companionModeRef.current;
      const isPenguin = mode === 'penguin' || mode === 'antarctic';
      const isAntarctic = !suppressRef.current && isPenguin && antarcticRef.current;

      // Smooth fade for Antarctic Snowfall (immediately cleared during full-view planet inspection!)
      const targetSnow = isAntarctic ? 1 : 0;
      const snowRate = suppressRef.current ? 12.0 : 2.2;
      snowAlphaRef.current += (targetSnow - snowAlphaRef.current) * Math.min(1, dt * snowRate);

      // 1. Update & Draw Confetti/Ice Burst + Antarctic Falling Snowflakes
      const burstCanvas = burstCanvasRef.current;
      const particles = particlesRef.current;
      if (burstCanvas) {
        const ctx = burstCanvas.getContext('2d');
        if (ctx) {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          ctx.clearRect(0, 0, vw, vh);

          // Gentle Antarctic snowfall when Antarctic theme is active
          if (snowAlphaRef.current > 0.015) {
            const flakes = snowFlakesRef.current;
            const sAlpha = snowAlphaRef.current;
            for (let i = 0; i < flakes.length; i++) {
              const f = flakes[i];
              f.y += f.vy * dt;
              f.x += (f.vx + Math.sin(now * 0.0016 + f.swayPhase) * 18) * dt;
              if (f.y > vh + 10) {
                f.y = -10;
                f.x = Math.random() * vw;
              }
              if (f.x < -10) f.x = vw + 10;
              if (f.x > vw + 10) f.x = -10;

              ctx.save();
              ctx.globalAlpha = f.alpha * sAlpha;
              if (f.crystal) {
                // Crisp 6-spoke Antarctic ice crystal
                ctx.translate(f.x, f.y);
                ctx.rotate(now * 0.0008 + f.swayPhase);
                ctx.strokeStyle = '#C8FFFF';
                ctx.lineWidth = 1;
                const len = f.r * 1.45;
                ctx.beginPath();
                for (let a = 0; a < 3; a++) {
                  const ang = (a * Math.PI) / 3;
                  ctx.moveTo(-Math.cos(ang) * len, -Math.sin(ang) * len);
                  ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
                }
                ctx.stroke();
              } else {
                // Soft glowing snowflake orb
                ctx.fillStyle = i % 2 === 0 ? '#E8FFFF' : '#94D8FF';
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          }

          // Click confetti & Antarctic belly-slide frost sparkles
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life += dt;
            if (p.life >= p.maxLife) {
              particles.splice(i, 1);
              continue;
            }
            p.vy += 360 * dt;
            p.vx *= 0.96;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.vrot * dt;

            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.isSequin) {
              ctx.beginPath();
              ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
            }
            ctx.restore();
          }
        }
      }

      // 2. Companion Kinematics (exact kyh.io steering + belly slide + Verlet scarf)
      if (companionGroupRef.current) {
        if (!st.hasPointer || mode === 'off' || suppressRef.current) {
          companionGroupRef.current.style.opacity = '0';
          if (bubblePosRef.current) bubblePosRef.current.style.opacity = '0';
        } else {
          companionGroupRef.current.style.opacity = '1';

          const mdx = st.mx - st.prevMx;
          const mdy = st.my - st.prevMy;
          const mDist = Math.hypot(mdx, mdy);
          st.mouseSpeed = st.mouseSpeed * 0.72 + (mDist / Math.max(dt, 0.008)) * 0.28;
          st.prevMx = st.mx;
          st.prevMy = st.my;

          if (mDist > 1.5) {
            const inv = 1 / mDist;
            const turn = Math.min(1, mDist / 80);
            st.backX += (-mdx * inv - st.backX) * turn;
            st.backY += (-mdy * inv - st.backY) * turn;
            const bl = Math.hypot(st.backX, st.backY) || 1;
            st.backX /= bl;
            st.backY /= bl;
          }

          const rawTargetX = st.mx + st.backX * 64;
          const rawTargetY = st.my + 42.5 + st.backY * 14;
          // Keep companion cleanly clear of the fixed top header and bottom orbital nav labels
          const targetX = Math.max(36, Math.min(window.innerWidth - 36, rawTargetX));
          const targetY = Math.max(96, Math.min(window.innerHeight - 86, rawTargetY));
          const dx = targetX - st.x;
          const dy = targetY - st.y;
          const dist = Math.hypot(dx, dy);

          const nearCreature =
            Math.abs(st.mx - st.x) < 26 && st.my >= st.y - 54 && st.my <= st.y + 8 && st.mouseSpeed < 120;

          if (nearCreature) {
            st.petTimer += dt;
            if (st.petTimer > 0.55 && st.phase !== 'flap') {
              st.phase = 'flap';
              st.phaseTimer = 1.05;
              st.petTimer = 0;
              showBubble(
                isAntarctic ? '❄️ ♥ ❄️' : PET_QUIPS[Math.floor(Math.random() * PET_QUIPS.length)],
                1300
              );
            }
          } else {
            st.petTimer = Math.max(0, st.petTimer - dt * 2);
          }

          if (mDist < 0.8) {
            st.idleTimer += dt;
            if (st.idleTimer > 22 && st.phase === 'walk' && dist < 35) {
              st.phase = 'doze';
              showBubble(isAntarctic ? '❄️ z z z' : 'z z z', 2400);
            }
          }

          if (st.mouseSpeed > 180 && dist > 42) st.fastTimer += dt;
          else st.fastTimer = Math.max(0, st.fastTimer - dt * 2);

          if (dist > 135) st.farTimer += dt;
          else st.farTimer = Math.max(0, st.farTimer - dt * 2);

          if (st.phase === 'walk' && (st.fastTimer > 0.18 || st.farTimer > 0.28)) {
            st.phase = 'slide';
            st.fastTimer = 0;
            st.farTimer = 0;
            const quips = isAntarctic ? ANTARCTIC_SLIDE_QUIPS : SLIDE_QUIPS;
            showBubble(quips[Math.floor(Math.random() * quips.length)], 1450);
          }

          if (st.phase === 'jump' || st.phase === 'flap') {
            st.phaseTimer -= dt;
            if (st.phase === 'jump') {
              const p = Math.max(0, Math.min(1, 1 - st.phaseTimer / 0.65));
              st.jumpLift = Math.sin(p * Math.PI) * 16;
            }
            if (st.phaseTimer <= 0) {
              st.phase = 'walk';
              st.jumpLift = 0;
            }
          } else {
            st.jumpLift = 0;
          }

          const isSlide = st.phase === 'slide';
          // Extra slick ice-slide velocity boost during Antarctic mode!
          const topSpeed = isSlide ? (isAntarctic ? 510 : 440) : mode === 'ghost' ? 165 : 105;
          const accel = isSlide ? 960 : 410;

          if (!nearCreature && dist > 8 && st.phase !== 'doze') {
            const desiredSpd = Math.min(topSpeed, dist * (isSlide ? 4.8 : 2.3));
            const desiredVx = (dx / dist) * desiredSpd;
            const desiredVy = (dy / dist) * desiredSpd;
            const ax = desiredVx - st.vx;
            const ay = desiredVy - st.vy;
            const al = Math.hypot(ax, ay) || 1;
            const maxDeltaV = accel * dt;
            const scale = al > maxDeltaV ? maxDeltaV / al : 1;
            st.vx += ax * scale;
            st.vy += ay * scale;
          } else {
            st.vx *= Math.exp(-9 * dt);
            st.vy *= Math.exp(-9 * dt);
          }

          st.x += st.vx * dt;
          st.y += st.vy * dt;

          const spd = Math.hypot(st.vx, st.vy);

          // Leave twinkling icy frost sparkles behind the penguin during Antarctic mode!
          if (isAntarctic && spd > 24) {
            st.iceTrailAccum += dt * (isSlide ? 45 : 14);
            if (st.iceTrailAccum >= 1) {
              st.iceTrailAccum = 0;
              particlesRef.current.push({
                x: st.x - st.facing * 8 + (Math.random() - 0.5) * 10,
                y: st.y - 2 + (Math.random() - 0.5) * 6,
                vx: -st.vx * 0.14 + (Math.random() - 0.5) * 28,
                vy: -25 - Math.random() * 40,
                rot: Math.random() * Math.PI,
                vrot: 4,
                size: isSlide ? 4.2 : 3.0,
                isSequin: true,
                color: ANTARCTIC_ICE_COLORS[Math.floor(Math.random() * ANTARCTIC_ICE_COLORS.length)],
                life: 0,
                maxLife: 0.45 + Math.random() * 0.25,
              });
            }
          }

          if (isSlide && st.mouseSpeed < 60 && dist < 85 && spd < 150) {
            st.phase = 'walk';
          }

          if (Math.abs(st.vx) > 10) {
            st.facing = st.vx >= 0 ? 1 : -1;
          } else if (Math.abs(st.mx - st.x) > 12) {
            st.facing = st.mx >= st.x ? 1 : -1;
          }

          if (spd > 6 && !isSlide) {
            st.gait += dt * Math.min(13, 4 + spd * 0.085);
          }
          const targetPitch = isSlide ? 56 : Math.sin(st.gait) * Math.min(8, spd * 0.08);
          st.slidePitch += (targetPitch - st.slidePitch) * Math.min(1, dt * 11);

          st.blinkTimer -= dt;
          if (st.blinkTimer <= 0) {
            st.isBlinking = !st.isBlinking;
            st.blinkTimer = st.isBlinking ? 0.13 : 2.2 + Math.random() * 3.4;
          }

          const bobY =
            mode === 'ghost'
              ? Math.sin(now * 0.0045) * 5.5 - st.jumpLift
              : (isSlide ? 6 : -Math.abs(Math.sin(st.gait)) * Math.min(4, spd * 0.04)) - st.jumpLift;

          companionGroupRef.current.setAttribute(
            'transform',
            `translate(${st.x.toFixed(1)}, ${(st.y + bobY).toFixed(1)})`
          );

          if (bodyGroupRef.current) {
            const lean = mode === 'ghost' ? Math.max(-16, Math.min(16, st.vx * 0.07)) : st.slidePitch;
            bodyGroupRef.current.setAttribute(
              'transform',
              `scale(${st.facing}, 1) rotate(${lean.toFixed(1)}, 0, -18)`
            );
          }

          if (isPenguin) {
            const footAmp = isSlide ? 0 : Math.min(5.5, spd * 0.06);
            if (leftFootRef.current) {
              leftFootRef.current.setAttribute(
                'transform',
                `translate(${(Math.sin(st.gait) * footAmp).toFixed(1)}, ${(Math.max(0, -Math.cos(st.gait)) * 2.5).toFixed(1)})`
              );
            }
            if (rightFootRef.current) {
              rightFootRef.current.setAttribute(
                'transform',
                `translate(${(-Math.sin(st.gait) * footAmp).toFixed(1)}, ${(Math.max(0, Math.cos(st.gait)) * 2.5).toFixed(1)})`
              );
            }

            const flapDeg =
              st.phase === 'flap'
                ? Math.sin(now * 0.036) * 42 - 28
                : isSlide
                  ? -48
                  : Math.sin(st.gait) * Math.min(16, spd * 0.14);
            if (leftWingRef.current) {
              leftWingRef.current.setAttribute('transform', `rotate(${(-flapDeg).toFixed(1)}, -11, -22)`);
            }
            if (rightWingRef.current) {
              rightWingRef.current.setAttribute('transform', `rotate(${flapDeg.toFixed(1)}, 11, -22)`);
            }

            const neckX = st.x - st.facing * (isSlide ? 4 : 3);
            const neckY = st.y + bobY - (isSlide ? 20 : 27);
            stepVerletChain(tail1, neckX, neckY, 6.8, dt, isSlide ? 60 : 260, 0.035);
            stepVerletChain(tail2, neckX - st.facing * 2, neckY + 2, 5.6, dt, isSlide ? 90 : 300, 0.045);

            if (scarfTail1Ref.current) scarfTail1Ref.current.setAttribute('d', chainToPath(tail1));
            if (scarfTail2Ref.current) scarfTail2Ref.current.setAttribute('d', chainToPath(tail2));
          } else if (mode === 'ghost' && ghostTailRef.current) {
            const w = Math.sin(now * 0.008) * 3.5;
            const w2 = Math.cos(now * 0.009) * 3.5;
            ghostTailRef.current.setAttribute(
              'd',
              `M -16 -10 C -16 -36, -12 -46, 0 -46 C 12 -46, 16 -36, 16 -10 Q ${(11 + w * 0.4).toFixed(1)} ${(1 + w2 * 0.4).toFixed(1)}, 6 -3 Q 0 ${(3 - w * 0.5).toFixed(1)}, -5 -3 Q ${(-11 + w2 * 0.4).toFixed(1)} ${(1 + w * 0.4).toFixed(1)}, -16 -10 Z`
            );
          }

          if (pupilsRef.current) {
            const edx = st.mx - st.x;
            const edy = st.my - (st.y - 34);
            const ed = Math.hypot(edx, edy) || 1;
            const px = (edx / ed) * 1.9 * st.facing;
            const py = (edy / ed) * 1.6;
            pupilsRef.current.setAttribute('transform', `translate(${px.toFixed(2)}, ${py.toFixed(2)})`);
          }
          if (eyelidsRef.current) {
            eyelidsRef.current.style.opacity = st.isBlinking || st.phase === 'doze' ? '1' : '0';
          }

          if (bubblePosRef.current) {
            bubblePosRef.current.style.opacity = '1';
            bubblePosRef.current.style.transform = `translate3d(${st.x.toFixed(1)}px, ${(st.y + bobY - (isAntarctic ? 66 : 58)).toFixed(1)}px, 0)`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove, { capture: true });
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('resize', resizeCanvas);
      window.clearTimeout(bubbleTimerRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isPenguin = companionMode === 'penguin' || companionMode === 'antarctic';
  const showAntarctic = isPenguin && antarcticActive;

  return (
    <>
      {/* Subtle Antarctic Aurora Australis Shimmer Overlay (hidden during full-view planet inspection!) */}
      <div
        aria-hidden="true"
        className={`antarctic-aurora pointer-events-none fixed inset-x-0 top-0 h-[36vh] z-[9] transition-opacity duration-[900ms] ${
          !suppressCompanion && showAntarctic ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* kyh.io Cursor Confetti + Antarctic Snowfall & Frost Trail Canvas */}
      <canvas
        ref={burstCanvasRef}
        className="pointer-events-none fixed inset-0 z-[58]"
        aria-hidden="true"
      />

      {/* kyh.io ThemeFollower Physics SVG Companion Overlay (cleanly hidden during 3D Planet Interior Inspection) */}
      <svg
        className={`pointer-events-none fixed inset-0 z-[55] w-full h-full overflow-hidden transition-opacity duration-200 ${
          suppressCompanion ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="kyhPenguinBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={showAntarctic ? '#182C48' : '#1D1830'} />
            <stop offset="100%" stopColor={showAntarctic ? '#0B172B' : '#0C0918'} />
          </linearGradient>
          <linearGradient id="kyhGhostFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF9F2" stopOpacity="0.96" />
            <stop offset="65%" stopColor="#E6DCFF" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#9B87FF" stopOpacity="0.62" />
          </linearGradient>
          <filter id="kyhSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="4.5"
              floodColor={showAntarctic ? '#58FFF5' : '#FFD24C'}
              floodOpacity={showAntarctic ? '0.45' : '0.28'}
            />
          </filter>
        </defs>

        {/* Verlet-physics 2-tail Scarf (shifts to glacial Aqua & Candy Sky Blue during Antarctic theme!) */}
        {isPenguin && (
          <g>
            <path
              ref={scarfTail2Ref}
              fill="none"
              stroke={showAntarctic ? '#57B8FF' : '#FF5C8D'}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              ref={scarfTail1Ref}
              fill="none"
              stroke={showAntarctic ? '#58FFF5' : '#FFD24C'}
              strokeWidth="5.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Companion Root Transform */}
        <g ref={companionGroupRef} style={{ opacity: 0 }} filter="url(#kyhSoftGlow)">
          {isPenguin && (
            <g ref={bodyGroupRef}>
              {/* Ground Shadow / Frosty Ice-Floe Disc during Antarctic Theme */}
              {showAntarctic ? (
                <ellipse
                  cx="0"
                  cy="2.5"
                  rx="19"
                  ry="5.2"
                  fill="rgba(124, 255, 249, 0.36)"
                  stroke="#E8FFFF"
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
              ) : (
                <ellipse cx="0" cy="2" rx="14" ry="4" fill="rgba(0,0,0,0.45)" />
              )}

              {/* Left & Right Candy-Tangerine Webbed Feet */}
              <g ref={leftFootRef}>
                <ellipse cx="-6" cy="0" rx="5.5" ry="2.6" fill="#FF8C42" />
              </g>
              <g ref={rightFootRef}>
                <ellipse cx="6" cy="0" rx="5.5" ry="2.6" fill="#FF8C42" />
              </g>

              {/* Left Flipper */}
              <g ref={leftWingRef}>
                <ellipse
                  cx="-13"
                  cy="-19"
                  rx="4.2"
                  ry="11"
                  transform="rotate(14, -13, -19)"
                  fill={showAntarctic ? '#142640' : '#181228'}
                  stroke={showAntarctic ? '#58FFF5' : '#FFD24C'}
                  strokeOpacity="0.38"
                  strokeWidth="0.8"
                />
              </g>

              {/* Torso & Head Silhouette */}
              <ellipse
                cx="0"
                cy="-20"
                rx="14.5"
                ry="19"
                fill="url(#kyhPenguinBody)"
                stroke={showAntarctic ? 'rgba(88,255,245,0.48)' : 'rgba(255,210,76,0.35)'}
                strokeWidth="1"
              />
              {/* Pearl Belly */}
              <ellipse cx="1.8" cy="-17" rx="9.5" ry="13.5" fill="#F8FFFF" />
              {/* Head */}
              <circle
                cx="0"
                cy="-35"
                r="11.5"
                fill="url(#kyhPenguinBody)"
                stroke={showAntarctic ? 'rgba(88,255,245,0.45)' : 'rgba(255,210,76,0.3)'}
                strokeWidth="0.9"
              />
              {/* Cheek Patch */}
              <ellipse cx="3.5" cy="-33.5" rx="7.2" ry="6.2" fill="#F8FFFF" opacity="0.96" />

              {/* Cozy Antarctic Knitted Polar Beanie (appears smoothly in Antarctic Theme!) */}
              {showAntarctic && (
                <g>
                  <path
                    d="M -10.5 -41 C -9 -52, 9 -52, 10.5 -41 Z"
                    fill="#57B8FF"
                    stroke="#E8FFFF"
                    strokeWidth="0.9"
                  />
                  <rect x="-11.5" y="-42.5" width="23" height="4.2" rx="2.1" fill="#E8FFFF" />
                  <circle cx="0" cy="-51.5" r="3.4" fill="#FFFFFF" stroke="#58FFF5" strokeWidth="0.8" />
                </g>
              )}

              {/* Right Flipper */}
              <g ref={rightWingRef}>
                <ellipse
                  cx="11.5"
                  cy="-19"
                  rx="4"
                  ry="10.5"
                  transform="rotate(-14, 11.5, -19)"
                  fill={showAntarctic ? '#142640' : '#181228'}
                  stroke={showAntarctic ? '#58FFF5' : '#FFD24C'}
                  strokeOpacity="0.4"
                  strokeWidth="0.8"
                />
              </g>

              {/* Scarf Collar */}
              <rect
                x="-11"
                y="-28.5"
                width="22"
                height="5.4"
                rx="2.7"
                fill={showAntarctic ? '#58FFF5' : '#FFD24C'}
              />
              <rect
                x="-4"
                y="-28.5"
                width="5"
                height="5.4"
                rx="1"
                fill={showAntarctic ? '#57B8FF' : '#FF5C8D'}
              />

              {/* Eyes + Tracking Pupils + Blink Lids */}
              <circle cx="1.5" cy="-35.5" r="2.6" fill="#FFFFFF" />
              <circle cx="7.4" cy="-35.5" r="2.4" fill="#FFFFFF" />
              <g ref={pupilsRef}>
                <circle cx="2" cy="-35.5" r="1.45" fill="#0B0714" />
                <circle cx="7.8" cy="-35.5" r="1.35" fill="#0B0714" />
                <circle cx="2.5" cy="-36.2" r="0.55" fill="#FFFFFF" />
                <circle cx="8.2" cy="-36.2" r="0.5" fill="#FFFFFF" />
              </g>
              <g ref={eyelidsRef} style={{ opacity: 0 }}>
                <line x1="-0.8" y1="-35.5" x2="3.8" y2="-35.5" stroke="#151026" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="5.2" y1="-35.5" x2="9.6" y2="-35.5" stroke="#151026" strokeWidth="1.8" strokeLinecap="round" />
              </g>

              {/* Rosy Cheek & Beak */}
              <ellipse cx="-1.5" cy="-32.5" rx="2.1" ry="1.2" fill="#FF5C8D" opacity="0.65" />
              <path d="M 8.5 -34.2 L 15.2 -32.2 L 8.5 -30.2 Z" fill="#FFD24C" stroke="#FF8C42" strokeWidth="0.7" />
            </g>
          )}

          {companionMode === 'ghost' && (
            <g ref={bodyGroupRef}>
              <path
                ref={ghostTailRef}
                d="M -16 -10 C -16 -36, -12 -46, 0 -46 C 12 -46, 16 -36, 16 -10 Q 11 1, 6 -3 Q 0 3, -5 -3 Q -11 1, -16 -10 Z"
                fill="url(#kyhGhostFill)"
                stroke="#FFD24C"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              <circle cx="-4" cy="-31" r="2.7" fill="#120C22" />
              <circle cx="5.5" cy="-31" r="2.7" fill="#120C22" />
              <g ref={pupilsRef}>
                <circle cx="-3.3" cy="-31.5" r="1.05" fill="#FFD24C" />
                <circle cx="6.2" cy="-31.5" r="1.05" fill="#FFD24C" />
              </g>
              <g ref={eyelidsRef} style={{ opacity: 0 }}>
                <line x1="-6.8" y1="-31" x2="-1.2" y2="-31" stroke="#120C22" strokeWidth="2" strokeLinecap="round" />
                <line x1="2.7" y1="-31" x2="8.3" y2="-31" stroke="#120C22" strokeWidth="2" strokeLinecap="round" />
              </g>
              <ellipse cx="-8.5" cy="-27" rx="2.4" ry="1.3" fill="#FF5C8D" opacity="0.6" />
              <ellipse cx="9.8" cy="-27" rx="2.4" ry="1.3" fill="#FF5C8D" opacity="0.6" />
            </g>
          )}
        </g>
      </svg>

      {/* Companion Speech Bubble */}
      <div
        ref={bubblePosRef}
        className="pointer-events-none fixed top-0 left-0 z-[56]"
        style={{ opacity: 0 }}
        aria-hidden="true"
      >
        {bubble && companionMode !== 'off' && (
          <div
            key={bubble.key}
            className={`kyh-speech-bubble whitespace-nowrap rounded-full border-[1.5px] px-2.5 py-1 text-[11px] font-mono font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.55)] ${
              showAntarctic
                ? 'border-candy-mint/85 bg-[#081A28]/92 text-[#C8FFFF]'
                : 'border-candy-gold/75 bg-[#120C20]/92 text-candy-goldLight'
            }`}
          >
            {bubble.text}
          </div>
        )}
      </div>

      {/* kyh.io Local Cursor-Attached Live Typing Bubble */}
      <div
        ref={chatPosRef}
        data-has-text={chatText ? '1' : '0'}
        className="pointer-events-none fixed top-0 left-0 z-[57]"
        aria-hidden="true"
      >
        {chatText && (
          <div
            className="block w-max max-w-60 rounded-xl rounded-tl-sm px-2.5 py-1 text-xs leading-snug font-semibold break-words text-[#090612] shadow-[0_8px_24px_rgba(255,210,76,0.38)]"
            style={{
              background: showAntarctic
                ? 'linear-gradient(180deg, #E8FFFF 0%, #58FFF5 55%, #57B8FF 100%)'
                : 'linear-gradient(180deg, #FFF3AE 0%, #FFD24C 60%, #FF9B42 100%)',
            }}
          >
            <span>{chatText}</span>
            <span className="kyh-caret ml-0.5 inline-block h-3 w-[1.5px] align-middle bg-[#090612]" />
          </div>
        )}
      </div>
    </>
  );
};

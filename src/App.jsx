import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  ArrowUpRight,
  ArrowDown,
  ArrowUp,
  Brain,
  Package,
  BarChart2,
  Wrench,
  FileSpreadsheet,
  Mail,
  Code,
  MessageSquare,
} from 'lucide-react';
import { ElementalUniverse } from './components/ElementalUniverse';
import { AtomicNameReveal } from './components/AtomicNameReveal';
import { PlanetNav, PLANET_SECTORS } from './components/PlanetNav';
import { ProjectsCarousel3D } from './components/ProjectsCarousel3D';
import { IridiumCard } from './components/IridiumCard';
import { Button } from './components/Button';
import { CustomCursor } from './components/CustomCursor';
import { PlanetFocusOverlay } from './components/PlanetFocusOverlay';
import { CELESTIAL_ORDER, PLANET_FOCUS_DATA } from './components/PlanetFocusData';

// ============================================================================
// REAL PORTFOLIO DATA (PRESERVED 100%)
// ============================================================================
const SKILLS_LIST = [
  {
    id: 'ai',
    title: 'AI Automation',
    icon: Brain,
    accent: '#FFD24C',
    glow: 'rgba(255, 210, 76, 0.32)',
    desc: 'Deploying intelligent bots powered by Advanced AI (Anthropic, Claude, Gemini, OpenAI, Meta), automated data flow, and predictive analytics.',
    tags: ['OpenAI', 'Claude', 'Gemini', 'Python', 'Zapier'],
  },
  {
    id: 'inventory',
    title: 'Inventory Management',
    icon: Package,
    accent: '#FF5C8D',
    glow: 'rgba(255, 92, 141, 0.3)',
    desc: 'Demand planning, stock optimization, warehouse layout design, and supply chain synergy.',
    tags: ['Demand Planning', 'Stock Opt', 'Warehouse Layout'],
  },
  {
    id: 'logistics',
    title: 'Logistics Strategy',
    icon: BarChart2,
    accent: '#FF8C42',
    glow: 'rgba(255, 140, 66, 0.3)',
    desc: 'Routing, fleet management, cost reduction, and process streamlining from end to end.',
    tags: ['Fleet Routing', 'Cost Reduction', 'End-to-End Ops'],
  },
  {
    id: 'stack',
    title: 'Tech Stack & Tools',
    icon: Wrench,
    accent: '#38F2D6',
    glow: 'rgba(56, 242, 214, 0.28)',
    desc: 'ERP Systems (Odoo, Zoho), Warehouse Management Systems (WMS), IMS, Next-Gen SaaS APIs.',
    tags: ['Odoo', 'Zoho', 'WMS', 'IMS', 'SaaS APIs'],
  },
  {
    id: 'bi',
    title: 'Data Analysis & BI',
    icon: FileSpreadsheet,
    accent: '#9B87FF',
    glow: 'rgba(155, 135, 255, 0.3)',
    desc: 'Advanced Microsoft Excel (Power Pivot, XLOOKUP), Power BI, KPI Dashboarding.',
    tags: ['Power BI', 'Power Pivot', 'XLOOKUP', 'KPI Suites'],
  },
];

const PROJECTS_LIST = [
  {
    title: 'Predictive Analytics AI',
    desc: 'Designed a forecasting model predicting inventory shortages 3 weeks in advance.',
    img: '/legacy/project2_enhanced.png',
    link: '/Project-Freight-Dashboard/index.html',
  },
  {
    title: 'Executive Freight Dashboard',
    desc: 'Interactive data suite tracking transit times, bottlenecks, and shrinkage.',
    img: '/legacy/project_kpi_dashboard.png',
    link: '/Project-Freight-Dashboard/index.html',
  },
  {
    title: 'Zero-Stock Automation Trigger',
    desc: 'Webhook system monitoring IMS to proactively alert procurement before stockouts.',
    img: '/legacy/project_automation_alert.png',
    link: '/Project-Automation-Trigger/index.html',
  },
  {
    title: 'Dynamic Fleet Routing Engine',
    desc: 'Predictive model to optimize multi-stop routes and minimize fuel consumption.',
    img: '/legacy/project_fleet_routing.png',
    link: '/Project-Fleet-Routing/index.html',
  },
  {
    title: 'Velocity-Based Warehouse Slotting',
    desc: 'Strategic planning tool reorganizing SKUs based on pick-velocity.',
    img: '/legacy/project_warehouse_slotting.png',
    link: '/Project-Warehouse-Slotting/index.html',
  },
  {
    title: 'WealthSync',
    desc: 'Smart personal finance application to sync and track wealth portfolios.',
    img: '/legacy/project_wealthsync.png',
    link: '/Project-Wealthsync/index.html',
  },
];

const ARTICLES_LIST = [
  {
    cat: 'Global Trade',
    title: 'Tariff Wars in 2026: How Supply Chains Are Being Reshaped',
    read: '12 min read',
    link: '/articles/tariff-wars-supply-chain-reshaping.html',
  },
  {
    cat: 'Technology',
    title: 'AI-Powered Demand Forecasting: The 2026 Revolution',
    read: '15 min read',
    link: '/articles/ai-demand-forecasting-revolution.html',
  },
  {
    cat: 'Technology',
    title: 'Building a Digital Twin of Your Inventory: Strategy',
    read: '13 min read',
    link: '/articles/digital-inventory-twin-strategy.html',
  },
  {
    cat: 'Supply Chain',
    title: 'Sustainable Logistics: Optimizing Routes for Lower Emissions',
    read: '10 min read',
    link: '/articles/route-optimization-last-mile-delivery.html',
  },
];

// ============================================================================
// EIGHTYTHREE-STYLE SPLIT-FLAP MISSION BOARD (HERO DEPARTURE + CONTACT ARRIVAL)
// ============================================================================
const SplitFlapText = ({ text }) => (
  <span className="inline-flex flex-wrap gap-[2px]">
    {text.split('').map((ch, idx) =>
      ch === ' ' ? (
        <span key={idx} className="w-1.5" />
      ) : (
        <span
          key={idx}
          className="split-flap-cell inline-flex items-center justify-center min-w-[15px] h-[20px] px-[2px] text-[11px] font-mono font-semibold text-candy-goldLight rounded-[2px]"
        >
          {ch}
        </span>
      )
    )}
  </span>
);

const useLiveClock = () => {
  const [timeStr, setTimeStr] = useState(() => new Date().toTimeString().slice(0, 8));
  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeStr(new Date().toTimeString().slice(0, 8));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  return timeStr;
};

const ArrivalMissionBoard = () => {
  const clock = useLiveClock();
  return (
    <div className="hidden xl:block pointer-events-auto w-full max-w-[376px] rounded-md border border-candy-gold/38 bg-gradient-to-b from-[#110B1E]/96 to-[#07050E]/97 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.8)] backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-candy-gold/20 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono tracking-[0.2em] text-candy-grape uppercase">
            NEPTUNE ORBIT
          </span>
          <span className="px-1.5 py-0.5 border border-candy-gold/35 text-[9px] font-mono tracking-[0.16em] text-candy-goldLight">
            SECTOR 06
          </span>
        </div>
        <span className="font-mono text-sm font-semibold tracking-[0.15em] text-candy-gold tabular-nums">
          {clock}
        </span>
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 items-center text-[10px] font-mono text-text-muted uppercase tracking-[0.14em] mb-3">
        <span>DESTINATION</span>
        <div>
          <SplitFlapText text="YOUR OPERATIONS" />
        </div>
        <span>MISSION</span>
        <span className="text-candy-goldLight/90">LOGISTICS · INVENTORY · AI</span>
      </div>

      <div className="flex items-center justify-between pt-2.5 border-t border-white/10 text-[10px] font-mono uppercase tracking-[0.16em]">
        <span className="inline-flex items-center gap-1.5 text-candy-mint">
          <span className="w-2 h-2 rounded-full bg-candy-mint shadow-[0_0_8px_#38F2D6]" />
          ARRIVED · 30.07 AU
        </span>
        <span className="text-candy-gold/85">SIGNAL LOCKED</span>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN APP — EIGHTYTHREE-DESIGN.DE FIXED STAGE + VIRTUAL SPACER ARCHITECTURE
// ============================================================================
export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSkill, setSelectedSkill] = useState(0);
  const [companionMode, setCompanionMode] = useState('penguin'); // 'penguin' | 'antarctic' | 'ghost' | 'off'
  const [inspectedPlanet, setInspectedPlanet] = useState(null); // null or 'sun' | 'mercury' | ... | 'neptune'

  // Mutable high-frequency refs (ZERO React re-renders during scroll or animation!)
  const scrollStateRef = useRef({ target: 0, current: 0, velocity: 0 });
  const solarSpeedRef = useRef(1);
  const heroOrbitRef = useRef({ yaw: 0, pitch: 0 });
  const pointerNdcRef = useRef({ x: -0.42, y: 0.22 });
  const bubblePulseRef = useRef({ count: 0 });
  const letterTargetsRef = useRef({ version: 0, points: [] });
  const revealElRef = useRef(null);
  const maxScrollRef = useRef(1);
  const stationScrollYRef = useRef([]);
  const activeIdxRef = useRef(0);

  // Hero 3D Solar System Planet Picking + 560fps Adaptive Outer-Surface Focus refs
  const planetClickRef = useRef({ seq: 0, ndcX: 0, ndcY: 0 });
  const hoverTooltipRef = useRef(null);
  const hoverTitleRef = useRef(null);
  const hoverSubRef = useRef(null);
  const heroSurfaceRef = useRef(null);
  const transitionMetaRef = useRef({ fromOrder: 3, toOrder: 3, fromHero: true });
  const focusOrbitRef = useRef({ yaw: -2.15, pitch: 0.24 });
  const focusZoomRef = useRef(1.06);
  const focusLightRef = useRef({ x: 0.82, y: 0.34, z: 0.78 });
  const autoSpinRef = useRef(true);
  const inspectedRef = useRef(null);

  useEffect(() => {
    inspectedRef.current = inspectedPlanet;
  }, [inspectedPlanet]);

  // Direct DOM refs updated smoothly in rAF
  const panelRefs = useRef([]);
  const progressFillRef = useRef(null);
  const telemetryRef = useRef(null);
  const pinElementRef = useRef(null);
  const pinTitleRef = useRef(null);
  const pinSubRef = useRef(null);
  const detailsRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  // Compute virtual scroll anchor positions once on mount & resize (NO layout reads inside scroll/rAF!)
  useEffect(() => {
    const computeMetrics = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      maxScrollRef.current = maxScroll;
      const totalSegs = PLANET_SECTORS.length - 1;
      stationScrollYRef.current = PLANET_SECTORS.map((_, idx) =>
        Math.round((idx / totalSegs) * maxScroll)
      );
      scrollStateRef.current.target = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };

    computeMetrics();
    window.addEventListener('resize', computeMetrics, { passive: true });
    return () => window.removeEventListener('resize', computeMetrics);
  }, []);

  // Passive native scroll listener (NEVER blocks wheel, NEVER triggers React state thrash)
  useEffect(() => {
    const onScroll = () => {
      const maxS = maxScrollRef.current || 1;
      scrollStateRef.current.target = Math.max(0, Math.min(1, window.scrollY / maxS));
    };
    const onPointerMove = (e) => {
      pointerNdcRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNdcRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  // Synchronize fixed panels opacity/visibility, bottom candy rail, and top AU/velocity telemetry at 60fps
  useEffect(() => {
    let rafId = 0;
    const totalSegs = PLANET_SECTORS.length - 1;

    const syncUI = () => {
      const curr = scrollStateRef.current.current;
      const vel = scrollStateRef.current.velocity;

      // 1. Update Bottom Candy Progress Rail clip-path (pixel-exact across all viewports)
      if (progressFillRef.current) {
        const rightClip = Math.max(0, 100 - curr * 100);
        progressFillRef.current.style.clipPath = `inset(0 ${rightClip.toFixed(3)}% 0 0)`;
      }

      // 2. Update Top Telemetry Pill (exact astronomical AU for each station + live warp velocity)
      if (telemetryRef.current) {
        const segFloat = Math.max(0, Math.min(1, curr)) * totalSegs;
        const s0 = Math.min(totalSegs - 1, Math.floor(segFloat));
        const lt = segFloat - s0;
        const auVal =
          PLANET_SECTORS[s0].au + (PLANET_SECTORS[s0 + 1].au - PLANET_SECTORS[s0].au) * lt;
        const au = auVal.toFixed(2);
        const kms = Math.round(vel * 420);
        telemetryRef.current.textContent =
          kms > 4 ? `${au} AU · ${kms} KM/S` : `${au} AU · IN ORBIT`;
      }

      // 3. Update active station index only when it actually changes
      const nearest = Math.max(0, Math.min(totalSegs, Math.round(curr * totalSegs)));
      if (nearest !== activeIdxRef.current) {
        activeIdxRef.current = nearest;
        setActiveIndex(nearest);
        if (nearest !== 0 && inspectedRef.current) {
          setInspectedPlanet(null);
        }
      }

      // 4. Pure Opacity + Visibility + Pointer-Events panel gating (eightythree-design.de exact mechanic)
      // Wide comfortable orbital dwell plateau + brief unobstructed 3D warp flight between planets
      for (let i = 0; i < PLANET_SECTORS.length; i++) {
        const el = panelRefs.current[i];
        if (!el) continue;
        const center = i / totalSegs;
        const dist = Math.abs(curr - center);

        let opacity = 0;
        if (dist <= 0.056) {
          opacity = 1;
        } else if (dist < 0.09) {
          opacity = 1 - (dist - 0.056) / 0.034;
        }

        // Fade Hero UI smoothly while inspecting a planet's 3D cutaway interior
        if (i === 0 && inspectedRef.current) {
          opacity = 0;
        }

        el.style.opacity = opacity.toFixed(3);
        el.style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
        el.style.pointerEvents = opacity > 0.65 ? 'auto' : 'none';
      }

      rafId = requestAnimationFrame(syncUI);
    };

    rafId = requestAnimationFrame(syncUI);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Warp directly to any planetary station (instant native scroll target + smoothed 3D camera warp!)
  const scrollToStation = useCallback((idx) => {
    setInspectedPlanet(null);
    const targetY = stationScrollYRef.current[idx] ?? 0;
    window.scrollTo({ top: targetY, behavior: 'auto' });
    if (detailsRef.current) detailsRef.current.open = false;
  }, []);

  const handleSelectPlanet = useCallback((planetId) => {
    const prevId = inspectedRef.current;
    const prevOrder = prevId ? (PLANET_FOCUS_DATA[prevId]?.orderIndex ?? 3) : 3;
    const nextOrder = PLANET_FOCUS_DATA[planetId]?.orderIndex ?? 3;
    transitionMetaRef.current = {
      fromOrder: prevOrder,
      toOrder: nextOrder,
      fromHero: !prevId,
    };
    setInspectedPlanet(planetId);
  }, []);

  // Hero drag-to-orbit + click-to-inspect planet handlers (NEVER captures wheel!)
  const onHeroDragDown = (e) => {
    dragStateRef.current.active = true;
    dragStateRef.current.moved = false;
    dragStateRef.current.startX = e.clientX;
    dragStateRef.current.startY = e.clientY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onHeroDragMove = (e) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    const totalMoved = Math.hypot(
      e.clientX - dragStateRef.current.startX,
      e.clientY - dragStateRef.current.startY
    );
    if (totalMoved > 6) {
      dragStateRef.current.moved = true;
    }
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    if (dragStateRef.current.moved) {
      heroOrbitRef.current.yaw += dx * 0.0065;
      heroOrbitRef.current.pitch = Math.max(
        -0.55,
        Math.min(0.65, heroOrbitRef.current.pitch + dy * 0.005)
      );
    }
  };
  const onHeroDragUp = (e) => {
    const wasClick = dragStateRef.current.active && !dragStateRef.current.moved;
    dragStateRef.current.active = false;
    if (wasClick) {
      const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
      planetClickRef.current = {
        seq: planetClickRef.current.seq + 1,
        ndcX,
        ndcY,
      };
    }
  };

  const cycleCompanion = () => {
    setCompanionMode((m) =>
      m === 'penguin' ? 'antarctic' : m === 'antarctic' ? 'ghost' : m === 'ghost' ? 'off' : 'penguin'
    );
  };

  const activeSkill = useMemo(() => SKILLS_LIST[selectedSkill], [selectedSkill]);

  return (
    <div className="relative min-h-screen bg-canvas font-sans text-text-main">
      {/* ====================================================================
          LAYER 1 (z-0): FIXED FULL-VIEWPORT 3D REALISTIC SOLAR SYSTEM STAGE
         ==================================================================== */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(135% 82% at 52% 108%, rgba(42, 22, 62, 0.78) 0%, rgba(13, 8, 24, 0.94) 54%, #07050E 100%)',
        }}
      >
        <Canvas
          camera={{ position: [-0.35, 1.65, 7.6], fov: 46 }}
          dpr={[1, 2.5]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <ElementalUniverse
              scrollStateRef={scrollStateRef}
              solarSpeedRef={solarSpeedRef}
              heroOrbitRef={heroOrbitRef}
              pointerNdcRef={pointerNdcRef}
              bubblePulseRef={bubblePulseRef}
              letterTargetsRef={letterTargetsRef}
              revealElRef={revealElRef}
              pinElementRef={pinElementRef}
              pinTitleRef={pinTitleRef}
              pinSubRef={pinSubRef}
              inspectedPlanet={inspectedPlanet}
              onSelectPlanet={handleSelectPlanet}
              planetClickRef={planetClickRef}
              hoverTooltipRef={hoverTooltipRef}
              hoverTitleRef={hoverTitleRef}
              hoverSubRef={hoverSubRef}
              heroSurfaceRef={heroSurfaceRef}
              transitionMetaRef={transitionMetaRef}
              focusOrbitRef={focusOrbitRef}
              focusZoomRef={focusZoomRef}
              focusLightRef={focusLightRef}
              autoSpinRef={autoSpinRef}
            />
          </Suspense>
        </Canvas>
      </div>

      {/* ====================================================================
          LAYER 1.5 (z-8): FLOATING 3D-PROJECTED ASTRONOMICAL CALLOUT PIN
         ==================================================================== */}
      <div
        ref={pinElementRef}
        className="hidden lg:flex fixed top-0 left-0 z-[8] pointer-events-none items-center gap-2.5 will-change-transform"
        style={{ opacity: 0 }}
        aria-hidden="true"
      >
        <span className="relative flex h-2.5 w-2.5 items-center justify-center">
          <span className="absolute inline-flex h-full w-full rounded-full bg-candy-gold/55 animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-candy-gold shadow-[0_0_8px_#FFD24C]" />
        </span>
        <span className="h-[1px] w-7 bg-gradient-to-r from-candy-gold/80 to-candy-gold/15" />
        <div className="px-2.5 py-1 bg-[#07050E]/90 border border-candy-gold/35 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.72)]">
          <div
            ref={pinTitleRef}
            className="font-mono text-[10px] font-semibold tracking-[0.18em] text-candy-goldLight uppercase whitespace-nowrap"
          >
            SOLAR SYSTEM · 8 PLANETS
          </div>
          <div
            ref={pinSubRef}
            className="font-mono text-[9px] tracking-[0.15em] text-text-main/80 uppercase whitespace-nowrap"
          >
            G2V STAR · DRAG TO ORBIT
          </div>
        </div>
      </div>

      {/* HERO 3D PLANET HOVER TOOLTIP (Appears when hovering any planet or Sun in Hero Solar System!) */}
      <div
        ref={hoverTooltipRef}
        className="hidden md:flex fixed top-0 left-0 z-[25] pointer-events-none items-center gap-2 will-change-transform transition-opacity duration-150"
        style={{ opacity: 0 }}
        aria-hidden="true"
      >
        <span className="w-2 h-2 rounded-full bg-candy-gold shadow-[0_0_10px_#FFD24C]" />
        <div className="px-2.5 py-1.5 rounded bg-[#0A0614]/92 border border-candy-gold/55 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.78)]">
          <div
            ref={hoverTitleRef}
            className="font-mono text-[10px] font-bold tracking-[0.18em] text-candy-goldLight uppercase whitespace-nowrap"
          >
            EARTH · 1.00 AU
          </div>
          <div
            ref={hoverSubRef}
            className="font-mono text-[9px] tracking-[0.14em] text-text-main/90 uppercase whitespace-nowrap"
          >
            CLICK FOR FULL HD VIEW
          </div>
        </div>
      </div>

      {/* ====================================================================
          LAYER 2 (z-2): NATIVE VIRTUAL SCROLL TRACK (EMPTY SPACERS — ZERO TRAPS)
         ==================================================================== */}
      <main className="relative z-[2] pointer-events-none">
        {PLANET_SECTORS.map((sector) => (
          <div
            key={sector.id}
            id={sector.id}
            style={{ height: `${sector.spacerVh}vh` }}
            aria-hidden="true"
          />
        ))}
      </main>

      {/* ====================================================================
          LAYER 3 (z-10): FIXED ALTERNATING EDITORIAL PLANET PANELS
         ==================================================================== */}
      <div className="fixed inset-0 z-10 pointer-events-none">
        {/* ------------------------------------------------------------------
            STATION 01: CLEAN HERO — CRISP NAME + CLICKABLE 3D SOLAR SYSTEM
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[0] = el;
          }}
          aria-label="Hero"
          className="scrim-hero absolute inset-0 flex flex-col px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 1, visibility: 'visible', pointerEvents: 'auto' }}
        >
          {/* Full-backdrop interactive surface: click any planet/Sun to focus outer surface, drag to orbit (never blocks wheel!) */}
          <div
            ref={heroSurfaceRef}
            onPointerDown={onHeroDragDown}
            onPointerMove={onHeroDragMove}
            onPointerUp={onHeroDragUp}
            onPointerCancel={onHeroDragUp}
            title="Click any planet to focus on its surface, or drag to orbit"
            className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
          />

          {/* Clean, Aligned Hero Name & Quick-Focus Solar System Strip */}
          <div className="relative z-10 my-auto w-full max-w-[548px] flex flex-col items-start pointer-events-none">
            <AtomicNameReveal
              active={activeIndex === 0 && !inspectedPlanet}
              letterTargetsRef={letterTargetsRef}
              revealElRef={revealElRef}
              onPulseBubbles={() => {
                bubblePulseRef.current.count += 1;
              }}
            />

            <p className="mt-5 font-mono text-xs sm:text-sm tracking-[0.24em] uppercase text-candy-goldLight/95 drop-shadow-[0_2px_12px_rgba(7,5,14,0.95)]">
              LOGISTICS &amp; OPERATIONS
            </p>

            {/* Interactive Solar System Cue + Direct Planet Surface Focus Selector */}
            <div className="mt-6 w-full max-w-[440px] pointer-events-auto">
              <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-text-muted mb-2.5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-candy-gold shadow-[0_0_8px_#FFD24C]" />
                <span>Click Any Planet to Focus · Drag to Orbit</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CELESTIAL_ORDER.map((id) => {
                  const p = PLANET_FOCUS_DATA[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectPlanet(id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-white/15 bg-[#0D0818]/78 hover:border-candy-gold hover:bg-candy-gold/15 backdrop-blur-md font-mono text-[9.5px] font-semibold tracking-[0.14em] uppercase text-text-main/90 hover:text-candy-goldLight transition-all"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: p.accent,
                          boxShadow: `0 0 6px ${p.accent}`,
                        }}
                      />
                      <span>{p.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToStation(1)}
              className="pointer-events-auto mt-6 inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-candy-gold hover:text-white transition-colors"
            >
              <span>Scroll to Explore</span>
              <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
            </button>
          </div>
        </section>

        {/* ------------------------------------------------------------------
            STATION 02: EARTH — ABOUT ME (LEFT PANEL | EARTH + MOON ON RIGHT)
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[1] = el;
          }}
          aria-label="About Me — Earth"
          className="scrim-left absolute inset-0 flex flex-col items-start px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <div className="my-auto w-full max-w-[548px]">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-candy-sky mb-1.5">
              02 · EARTH · ORIGIN &amp; IDENTITY
            </p>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-candy-gold mb-3">
              SELF-TAUGHT INVENTORY &amp; AI LEADER
            </p>

            <h2 className="text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] text-white mb-5 sm:whitespace-nowrap">
              About <span className="text-candy-gold-gradient font-semibold">Me.</span>
            </h2>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 mb-5">
              {/* Compact Profile Portrait with Candy Golden Orbital Ring */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
                <div className="absolute -inset-2 rounded-full border border-dashed border-candy-gold/45 animate-spin-slow pointer-events-none" />
                <div className="absolute -inset-1 rounded-xl border border-candy-sky/50 shadow-[0_0_24px_rgba(87,184,255,0.3)] pointer-events-none" />
                <div className="w-full h-full rounded-xl overflow-hidden border border-candy-gold/45 bg-canvas relative z-10">
                  <img
                    src="/legacy/profile.jpg"
                    alt="Anas Latheef"
                    className="w-full h-full object-cover contrast-110"
                  />
                </div>
              </div>

              <p className="text-sm sm:text-[15px] text-text-main/90 font-light leading-relaxed">
                As a self-taught Inventory Leader, I&apos;ve mastered the art of organizing, scaling, and optimizing complex supply chains. Bridging the gap between traditional logistics and cutting-edge artificial intelligence to build smarter, faster, and highly reactive systems.
              </p>
            </div>

            {/* Balanced 2x2 Architectural Pillars Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-5">
              {['SUPPLY CHAIN ARCHITECTURE', 'INVENTORY OPTIMIZATION', 'AI AUTOMATION', 'WMS / ERP SYSTEMS'].map(
                (pill) => (
                  <span
                    key={pill}
                    className="px-3 py-2 border border-candy-sky/30 bg-[#0D0818]/78 font-mono text-[10px] tracking-[0.14em] text-candy-goldLight/95 uppercase text-left"
                  >
                    {pill}
                  </span>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToStation(2)}
              className="kyh-link font-mono text-[11px] tracking-[0.18em] uppercase pb-1"
            >
              NEXT ORBIT · SATURN SKILLS →
            </button>
          </div>
        </section>

        {/* ------------------------------------------------------------------
            STATION 03: SATURN — SKILLS & STACK (RIGHT PANEL | SATURN ON LEFT)
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[2] = el;
          }}
          aria-label="Skills — Saturn"
          className="scrim-right absolute inset-0 flex flex-col items-end px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <div className="my-auto w-full max-w-[548px]">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-candy-gold mb-1.5">
              03 · SATURN · CORE CAPABILITIES
            </p>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-candy-tangerine mb-3">
              MULTI-RING TECHNICAL ARSENAL
            </p>

            <h2 className="text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] text-white mb-4 sm:whitespace-nowrap">
              Skills &amp; <span className="text-candy-gold-gradient font-semibold">Stack.</span>
            </h2>

            {/* Full-Width Aligned 5-Tab Candy Selector Strip */}
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 mb-3.5">
              {SKILLS_LIST.map((sk, idx) => {
                const Icon = sk.icon;
                const isSel = selectedSkill === idx;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => setSelectedSkill(idx)}
                    style={{
                      borderColor: isSel ? sk.accent : 'rgba(255,255,255,0.14)',
                      color: isSel ? '#07050E' : '#FFF9F2',
                      backgroundColor: isSel ? sk.accent : 'rgba(15, 10, 26, 0.78)',
                      boxShadow: isSel ? `0 0 18px ${sk.glow}` : 'none',
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-2 py-2 border font-mono text-[10px] font-semibold tracking-[0.1em] uppercase transition-all"
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{sk.title.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Focused Skill Spotlight Card */}
            <IridiumCard className="p-4 sm:p-5 mb-3.5" glowColor={activeSkill.glow}>
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="p-2 rounded-lg border shrink-0"
                    style={{
                      borderColor: `${activeSkill.accent}66`,
                      backgroundColor: `${activeSkill.accent}1A`,
                      color: activeSkill.accent,
                    }}
                  >
                    <activeSkill.icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-base sm:text-xl font-display font-bold text-white truncate">
                    {activeSkill.title}
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-candy-gold/80 tracking-[0.16em] shrink-0 tabular-nums">
                  0{selectedSkill + 1} / 0{SKILLS_LIST.length}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-text-main/90 leading-relaxed mb-3.5">
                {activeSkill.desc}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeSkill.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      borderColor: `${activeSkill.accent}55`,
                      color: activeSkill.accent,
                    }}
                    className="px-2.5 py-0.5 rounded-full border bg-black/35 font-mono text-[10px] font-semibold tracking-wider uppercase"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </IridiumCard>

            {/* Symmetrical Full-Width 6-Column Overview Matrix (3 on row 1 + 2 equal-width on row 2) */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {SKILLS_LIST.map((sk, idx) => (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => setSelectedSkill(idx)}
                  className={`text-left px-3 py-2 border transition-all ${
                    idx < 3 ? 'sm:col-span-2' : 'sm:col-span-3'
                  } ${idx === 4 ? 'col-span-2 sm:col-span-3' : ''} ${
                    selectedSkill === idx
                      ? 'border-candy-gold/75 bg-candy-gold/12'
                      : 'border-white/12 bg-[#0D0818]/72 hover:border-candy-gold/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: sk.accent, boxShadow: `0 0 8px ${sk.accent}` }}
                    />
                    <span className="font-mono text-[10px] text-white/95 uppercase tracking-wider truncate">
                      {sk.title}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------
            STATION 04: MARS — DEPLOYED PROJECTS (LEFT PANEL | MARS ON RIGHT)
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[3] = el;
          }}
          aria-label="Projects — Mars"
          className="scrim-left absolute inset-0 flex flex-col items-start px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <div className="my-auto w-full max-w-[548px]">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-candy-strawberry mb-1.5">
              04 · MARS · SYSTEMS DEPLOYED
            </p>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-candy-gold mb-3">
              PRODUCTION LOGISTICS &amp; AI PLATFORMS
            </p>

            <h2 className="text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] text-white mb-5 sm:whitespace-nowrap">
              Systems <span className="text-candy-gold-gradient font-semibold">Deployed.</span>
            </h2>

            <ProjectsCarousel3D projects={PROJECTS_LIST} active={activeIndex === 3} />
          </div>
        </section>

        {/* ------------------------------------------------------------------
            STATION 05: JUPITER — ARTICLES (RIGHT PANEL | JUPITER ON LEFT)
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[4] = el;
          }}
          aria-label="Articles — Jupiter"
          className="scrim-right absolute inset-0 flex flex-col items-end px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <div className="my-auto w-full max-w-[548px]">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-candy-tangerine mb-1.5">
              05 · JUPITER · RESEARCH &amp; DISPATCHES
            </p>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-candy-gold mb-3">
              SUPPLY CHAIN &amp; AI INTELLIGENCE
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-[clamp(30px,4vw,56px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] text-white whitespace-nowrap">
                Latest <span className="text-candy-gold-gradient font-semibold">Articles.</span>
              </h2>
              <a
                href="/articles/index.html"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 border border-candy-gold/45 bg-candy-gold/10 hover:bg-candy-gold hover:text-[#07050E] font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-candy-goldLight transition-colors"
              >
                All 25 Articles <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ARTICLES_LIST.map((art, i) => (
                <a
                  key={art.title}
                  href={art.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block"
                >
                  <IridiumCard
                    className="p-3.5 sm:p-4 h-full flex flex-col justify-between"
                    glowColor={
                      i % 2 === 0
                        ? 'rgba(255, 140, 66, 0.30)'
                        : 'rgba(255, 210, 76, 0.30)'
                    }
                  >
                    <div>
                      <span className="inline-block px-2 py-0.5 mb-2 border border-candy-tangerine/40 bg-candy-tangerine/12 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-candy-goldLight">
                        {art.cat}
                      </span>
                      <h3 className="text-[13px] sm:text-sm font-display font-semibold text-white group-hover:text-candy-gold transition-colors leading-snug">
                        {art.title}
                      </h3>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-text-muted">
                      <span>{art.read}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-candy-gold group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  </IridiumCard>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------
            STATION 06: NEPTUNE — CONTACT FINALE (BOOKEND BOARD LEFT + CTA RIGHT)
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[5] = el;
          }}
          aria-label="Contact — Neptune"
          className="scrim-right absolute inset-0 flex flex-col items-end px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          {/* Top-Left Arrival Split-Flap Board anchored cleanly on xl+ with zero overlap */}
          <div className="hidden xl:block absolute top-[116px] left-[5vw] z-10">
            <ArrivalMissionBoard />
          </div>

          {/* Vertically Centered Right Contact CTA Block (identical column alignment to Saturn & Jupiter) */}
          <div className="my-auto w-full max-w-[548px]">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-candy-grape mb-1.5">
              06 · NEPTUNE · FINAL ORBIT · CONTACT
            </p>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-candy-gold mb-3">
              READY FOR MISSION DEPLOYMENT
            </p>

            <h2 className="text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] text-white mb-4 sm:whitespace-nowrap">
              Initiate <span className="text-candy-gold-gradient font-semibold">Contact.</span>
            </h2>

            <p className="text-sm sm:text-[15px] text-text-main/88 font-light leading-relaxed max-w-[490px] mb-6">
              Ready to synthesize logistics and artificial intelligence for your operations? Transmit a message directly to my terminal.
            </p>

            {/* Pixel-Matched Equal-Height Primary & Secondary CTA Row */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <Button
                variant="primary"
                onClick={() =>
                  window.open(
                    'https://docs.google.com/forms/u/0/d/e/1FAIpQLSf1ympkMUXgh4KR5ll1M7aBzLGDx3RIGP2Wwr80wPJjQpOSeg/viewform',
                    '_blank'
                  )
                }
                className="h-11 px-5 py-0 border border-transparent shadow-[0_0_32px_rgba(255,210,76,0.4)]"
              >
                <Mail className="w-4 h-4 mr-2" />
                Transmit Message
                <ArrowUpRight className="w-4 h-4 ml-2" />
              </Button>

              <button
                type="button"
                onClick={() => scrollToStation(0)}
                className="inline-flex items-center justify-center gap-1.5 h-11 px-5 border border-white/25 hover:border-candy-gold bg-[#0D0818]/72 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-text-main hover:text-candy-goldLight transition-colors"
              >
                Return to Sol <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/12">
              <div className="flex items-center gap-5">
                <a
                  href="https://github.com/anaslatheef369-coder"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kyh-link inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] pb-0.5"
                >
                  <Code className="w-3.5 h-3.5" /> GitHub
                </a>
                <a
                  href="https://wa.me/971564878321"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kyh-link inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] pb-0.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </div>

              <span className="font-mono text-[10px] tracking-[0.16em] text-text-muted/70 uppercase">
                SYSTEM OPERATIONAL // ANAS LATHEEF © 2026
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* ====================================================================
          LAYER 3.5 (z-45): FULL-VIEW ULTRA-HD 3D PLANET EXPLORER
         ==================================================================== */}
      {inspectedPlanet && (
        <PlanetFocusOverlay
          key={inspectedPlanet}
          planetId={inspectedPlanet}
          onSelectPlanet={handleSelectPlanet}
          onClose={() => setInspectedPlanet(null)}
          focusOrbitRef={focusOrbitRef}
          focusZoomRef={focusZoomRef}
          focusLightRef={focusLightRef}
          autoSpinRef={autoSpinRef}
        />
      )}

      {/* ====================================================================
          LAYER 4 (z-50): FIXED TOP TELEMETRY BANNER (Aligned cleanly to 5vw right grid)
         ==================================================================== */}
      <header
        role="banner"
        className={`fixed top-0 left-0 right-0 z-50 px-5 sm:px-8 lg:px-[5vw] py-3.5 sm:py-4 flex items-center justify-end pointer-events-none gap-3 transition-opacity duration-300 ${
          inspectedPlanet ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Right Minimal Planet Status + Penguin/Antarctic Companion Switcher */}
        <div
          className={`${
            inspectedPlanet ? 'pointer-events-none' : 'pointer-events-auto'
          } flex items-center rounded-full border border-candy-gold/25 bg-[#0D0818]/86 backdrop-blur-md divide-x divide-candy-gold/20 text-[10px] font-mono tracking-[0.16em] uppercase shadow-[0_6px_24px_rgba(0,0,0,0.45)]`}
        >
          <div className="flex items-center gap-2 px-3 py-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: PLANET_SECTORS[activeIndex].color,
                boxShadow: `0 0 8px ${PLANET_SECTORS[activeIndex].color}`,
              }}
            />
            <span className="hidden md:inline text-candy-goldLight">
              {PLANET_SECTORS[activeIndex].shortLabel}
            </span>
            <span ref={telemetryRef} className={activeIndex === 0 ? 'hidden' : 'text-text-muted'}>
              0.00 AU · IN ORBIT
            </span>
          </div>

          <button
            type="button"
            onClick={cycleCompanion}
            title="Switch cursor companion (Penguin / Antarctic / Ghost / Off)"
            className={`px-3 py-1.5 transition-colors whitespace-nowrap ${
              companionMode === 'antarctic'
                ? 'text-candy-mint hover:text-white'
                : 'text-candy-gold hover:text-white'
            }`}
          >
            {companionMode === 'penguin'
              ? 'PENGUIN'
              : companionMode === 'antarctic'
                ? 'ANTARCTIC ❄'
                : companionMode === 'ghost'
                  ? 'GHOST'
                  : 'OFF'}
          </button>
        </div>
      </header>

      {/* ====================================================================
          LAYER 5 (z-60): FIXED TOP-RIGHT QUICK NAVIGATION BAR (Aligned flush with Header & Columns)
         ==================================================================== */}
      <nav
        aria-label="Direct Orbital Navigation"
        className={`fixed z-[60] right-5 sm:right-8 lg:right-[5vw] left-5 sm:left-auto top-[52px] sm:top-[60px] flex items-center justify-end gap-1.5 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0 transition-opacity duration-300 ${
          inspectedPlanet ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
      >
        {/* Sectors Dropdown */}
        <details ref={detailsRef} className="relative shrink-0">
          <summary className="list-none cursor-pointer px-3 py-1.5 border border-candy-gold/55 bg-[#0D0818]/88 backdrop-blur-md font-mono text-[10px] font-semibold tracking-[0.16em] text-candy-goldLight hover:border-candy-gold hover:text-white uppercase select-none transition-colors">
            SECTORS ▾
          </summary>
          <div className="absolute right-0 mt-1.5 w-60 border border-candy-gold/30 bg-[#0E091A]/96 backdrop-blur-xl py-1.5 shadow-[0_16px_44px_rgba(0,0,0,0.78)]">
            {PLANET_SECTORS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollToStation(idx)}
                className={`w-full px-3.5 py-2 flex items-center justify-between gap-4 text-left font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                  activeIndex === idx
                    ? 'bg-candy-gold/15 text-candy-goldLight font-semibold'
                    : 'text-text-muted hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: s.color, boxShadow: `0 0 8px ${s.color}` }}
                  />
                  {s.number} · {s.label}
                </span>
                <span className="text-[9px] opacity-75 whitespace-nowrap">{s.planet}</span>
              </button>
            ))}
          </div>
        </details>

        <button
          type="button"
          onClick={() => scrollToStation(3)}
          className="shrink-0 px-3 py-1.5 border border-white/18 bg-[#0D0818]/85 backdrop-blur-md font-mono text-[10px] font-semibold tracking-[0.16em] text-text-main hover:border-candy-strawberry hover:text-candy-strawberry uppercase transition-colors"
        >
          PROJECTS
        </button>

        <button
          type="button"
          onClick={() => scrollToStation(5)}
          className="shrink-0 px-3.5 py-1.5 bg-candy-gold hover:bg-[#FFF9F2] font-mono text-[10px] font-bold tracking-[0.16em] text-[#07050E] uppercase transition-colors shadow-[0_0_20px_rgba(255,210,76,0.38)]"
        >
          CONTACT ↗
        </button>
      </nav>

      {/* ====================================================================
          LAYER 6 (z-40): FIXED BOTTOM MULTI-STOP CANDY ORBITAL RAIL
         ==================================================================== */}
      <PlanetNav
        activeIndex={activeIndex}
        progressFillRef={progressFillRef}
        onSelectStation={scrollToStation}
        hidden={Boolean(inspectedPlanet)}
      />

      {/* ====================================================================
          LAYER 7 (z-55..58): KYH.IO GILDED CURSOR + PHYSICS COMPANION
         ==================================================================== */}
      <CustomCursor
        companionMode={companionMode}
        suppressCompanion={Boolean(inspectedPlanet)}
      />
    </div>
  );
}

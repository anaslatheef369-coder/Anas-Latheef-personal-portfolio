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
  Sun,
  Moon,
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
import { GlobalIntelSection } from './components/GlobalIntelSection';

// ============================================================================
// REAL PORTFOLIO DATA (PRESERVED 100%)
// ============================================================================
const SKILLS_LIST = [
  {
    id: 'ai',
    title: 'AI Automation',
    icon: Brain,
    accent: '#F6CBD4',
    glow: 'rgba(246, 203, 212, 0.32)',
    desc: 'Deploying intelligent bots powered by Advanced AI (Anthropic, Claude, Gemini, OpenAI, Meta), automated data flow, and predictive analytics.',
    tags: ['OpenAI', 'Claude', 'Gemini', 'Python', 'Zapier'],
  },
  {
    id: 'inventory',
    title: 'Inventory Management',
    icon: Package,
    accent: '#EA89A2',
    glow: 'rgba(234, 137, 162, 0.30)',
    desc: 'Demand planning, stock optimization, warehouse layout design, and supply chain synergy.',
    tags: ['Demand Planning', 'Stock Opt', 'Warehouse Layout'],
  },
  {
    id: 'logistics',
    title: 'Logistics Strategy',
    icon: BarChart2,
    accent: '#F1AABA',
    glow: 'rgba(241, 170, 186, 0.30)',
    desc: 'Routing, fleet management, cost reduction, and process streamlining from end to end.',
    tags: ['Fleet Routing', 'Cost Reduction', 'End-to-End Ops'],
  },
  {
    id: 'stack',
    title: 'Tech Stack & Tools',
    icon: Wrench,
    accent: '#FFEAEE',
    glow: 'rgba(255, 234, 238, 0.28)',
    desc: 'ERP Systems (Odoo, Zoho), Warehouse Management Systems (WMS), IMS, Next-Gen SaaS APIs.',
    tags: ['Odoo', 'Zoho', 'WMS', 'IMS', 'SaaS APIs'],
  },
  {
    id: 'bi',
    title: 'Data Analysis & BI',
    icon: FileSpreadsheet,
    accent: '#D8B2BA',
    glow: 'rgba(216, 178, 186, 0.30)',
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
          className="split-flap-cell inline-flex items-center justify-center min-w-[15px] h-[20px] px-[2px] text-[11px] font-mono font-semibold text-blush-light rounded-[2px]"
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

const ArrivalMissionBoard = ({ themeMode = 'night' }) => {
  const clock = useLiveClock();
  const isDay = themeMode === 'day';
  return (
    <div
      className={`hidden xl:block pointer-events-auto w-full max-w-[376px] rounded-md border p-4 backdrop-blur-md transition-colors duration-300 ${
        isDay
          ? 'border-[#4A0F24]/25 bg-gradient-to-b from-white/90 to-[#FFEAEE]/95 shadow-[0_18px_44px_rgba(74,15,36,0.14)]'
          : 'border-blush/40 bg-gradient-to-b from-[#4A0F24]/90 to-[#1D0008]/95 shadow-[0_18px_50px_rgba(0,0,0,0.8)]'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b pb-2.5 mb-3 ${
          isDay ? 'border-[#4A0F24]/15' : 'border-blush/20'
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-mono tracking-[0.2em] uppercase ${
              isDay ? 'text-[#8F2D49]' : 'text-rose'
            }`}
          >
            NEPTUNE ORBIT
          </span>
          <span
            className={`px-1.5 py-0.5 border text-[9px] font-mono tracking-[0.16em] ${
              isDay
                ? 'border-[#4A0F24]/25 text-[#4A0F24] bg-[#FFEAEE]'
                : 'border-blush/35 text-blush-light'
            }`}
          >
            SECTOR 06
          </span>
        </div>
        <span
          className={`font-mono text-sm font-semibold tracking-[0.15em] tabular-nums ${
            isDay ? 'text-[#4A0F24]' : 'text-blush'
          }`}
        >
          {clock}
        </span>
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 items-center text-[10px] font-mono text-text-muted uppercase tracking-[0.14em] mb-3">
        <span>DESTINATION</span>
        <div>
          <SplitFlapText text="YOUR OPERATIONS" />
        </div>
        <span>MISSION</span>
        <span className={isDay ? 'text-[#4A0F24] font-semibold' : 'text-blush-light/90'}>
          LOGISTICS · INVENTORY · AI
        </span>
      </div>

      <div
        className={`flex items-center justify-between pt-2.5 border-t text-[10px] font-mono uppercase tracking-[0.16em] ${
          isDay ? 'border-[#4A0F24]/15' : 'border-white/10'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 ${
            isDay ? 'text-[#125E10] font-semibold' : 'text-kelly'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-kelly shadow-[0_0_8px_#2DC92A]" />
          ARRIVED · 30.07 AU
        </span>
        <span className={isDay ? 'text-[#4A0F24]/85' : 'text-blush/85'}>SIGNAL LOCKED</span>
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
  const [intelModalOpen, setIntelModalOpen] = useState(false);
  const [themeMode, setThemeMode] = useState(() => {
    if (typeof window === 'undefined') return 'night';
    try {
      return window.localStorage.getItem('portfolio-theme') === 'day' ? 'day' : 'night';
    } catch {
      return 'night';
    }
  });
  const isDay = themeMode === 'day';

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    try {
      window.localStorage.setItem('portfolio-theme', themeMode);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeMode === 'day' ? '#FFF6F8' : '#4A0F24');
  }, [themeMode]);

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => (prev === 'day' ? 'night' : 'day'));
  }, []);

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
        className="fixed inset-0 z-0 pointer-events-none transition-colors duration-500"
        style={{
          background: isDay
            ? '#020206'
            : 'radial-gradient(135% 82% at 52% 108%, rgba(24, 6, 14, 0.92) 0%, rgba(11, 2, 7, 0.96) 52%, #020206 100%)',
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
              themeMode={themeMode}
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
          <span className="absolute inline-flex h-full w-full rounded-full bg-blush/55 animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blush shadow-[0_0_8px_#F6CBD4]" />
        </span>
        <span
          className={`h-[1px] w-7 bg-gradient-to-r ${
            isDay ? 'from-[#4A0F24]/70 to-[#4A0F24]/15' : 'from-blush/80 to-blush/15'
          }`}
        />
        <div
          className={`px-2.5 py-1 border backdrop-blur-md ${
            isDay
              ? 'bg-[#FFF6F8]/90 border-[#4A0F24]/25 shadow-[0_8px_24px_rgba(74,15,36,0.14)]'
              : 'bg-[#130004]/90 border-blush/35 shadow-[0_8px_24px_rgba(0,0,0,0.72)]'
          }`}
        >
          <div
            ref={pinTitleRef}
            className={`font-mono text-[10px] font-semibold tracking-[0.18em] uppercase whitespace-nowrap ${
              isDay ? 'text-[#4A0F24]' : 'text-blush-light'
            }`}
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
        <span
          className={`w-2 h-2 rounded-full ${
            isDay
              ? 'bg-[#8F2D49] shadow-[0_0_8px_rgba(143,45,73,0.45)]'
              : 'bg-blush shadow-[0_0_10px_#F6CBD4]'
          }`}
        />
        <div
          className={`px-2.5 py-1.5 rounded border backdrop-blur-md ${
            isDay
              ? 'bg-[#FFF6F8]/90 border-[#4A0F24]/30 shadow-[0_10px_28px_rgba(74,15,36,0.14)]'
              : 'bg-[#1D0008]/90 border-blush/55 shadow-[0_10px_28px_rgba(0,0,0,0.78)]'
          }`}
        >
          <div
            ref={hoverTitleRef}
            className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase whitespace-nowrap ${
              isDay ? 'text-[#4A0F24]' : 'text-blush-light'
            }`}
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

            <div
              className={
                isDay
                  ? 'mt-4 w-full max-w-[468px] rounded-xl border border-[#F6CBD4]/75 bg-[#FFF6F8]/90 backdrop-blur-xl p-4 sm:p-5 shadow-[0_18px_48px_rgba(0,0,0,0.52)] pointer-events-auto'
                  : 'contents'
              }
            >
            <p
              className={`${isDay ? '' : 'mt-5 '}font-mono text-xs sm:text-sm tracking-[0.24em] uppercase ${
                isDay
                  ? 'text-[#4A0F24] font-semibold'
                  : 'text-blush-light/95 drop-shadow-[0_2px_12px_rgba(19,0,4,0.95)]'
              }`}
            >
              LOGISTICS &amp; OPERATIONS
            </p>

            {/* Interactive Solar System Cue + Direct Planet Surface Focus Selector */}
            <div className={`${isDay ? 'mt-4' : 'mt-6'} w-full max-w-[440px] pointer-events-auto`}>
              <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-text-muted mb-2.5 flex items-center gap-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isDay
                      ? 'bg-[#8F2D49]'
                      : 'bg-blush shadow-[0_0_8px_#F6CBD4]'
                  }`}
                />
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
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border backdrop-blur-md font-mono text-[9.5px] font-semibold tracking-[0.14em] uppercase transition-all ${
                        isDay
                          ? 'border-[#4A0F24]/20 bg-white/80 hover:border-[#4A0F24] hover:bg-[#FFEAEE] text-[#4A0F24]'
                          : 'border-white/15 bg-[#1D0008]/80 hover:border-blush hover:bg-blush/15 text-text-main/90 hover:text-blush-light'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: p.accent,
                          boxShadow: isDay ? 'none' : `0 0 6px ${p.accent}`,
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
              className={`pointer-events-auto ${isDay ? 'mt-4' : 'mt-6'} inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase transition-colors ${
                isDay
                  ? 'text-[#4A0F24] hover:text-[#8F2D49] font-semibold'
                  : 'text-blush hover:text-white'
              }`}
            >
              <span>Scroll to Explore</span>
              <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
            </button>
            </div>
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
          <div
            className={`my-auto w-full max-w-[548px] ${
              isDay
                ? 'rounded-2xl border border-[#F6CBD4]/75 bg-[#FFF6F8]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)]'
                : ''
            }`}
          >
            <p
              className={`font-mono text-[10px] tracking-[0.22em] uppercase mb-1.5 ${
                isDay ? 'text-[#8F2D49]' : 'text-blush'
              }`}
            >
              02 · EARTH · ORIGIN &amp; IDENTITY
            </p>
            <p
              className={`font-mono text-[11px] tracking-[0.16em] uppercase mb-3 ${
                isDay ? 'text-[#4A0F24]' : 'text-blush'
              }`}
            >
              SELF-TAUGHT INVENTORY &amp; AI LEADER
            </p>

            <h2
              className={`text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] mb-5 sm:whitespace-nowrap ${
                isDay ? 'text-[#4A0F24]' : 'text-white'
              }`}
            >
              About <span className="text-blush-gradient font-semibold">Me.</span>
            </h2>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 mb-5">
              {/* Compact Profile Portrait with Blush/Wine Orbital Ring */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
                <div
                  className={`absolute -inset-2 rounded-full border border-dashed animate-spin-slow pointer-events-none ${
                    isDay ? 'border-[#4A0F24]/45' : 'border-blush/45'
                  }`}
                />
                <div
                  className={`absolute -inset-1 rounded-xl border pointer-events-none ${
                    isDay
                      ? 'border-[#4A0F24]/30 shadow-[0_0_24px_rgba(74,15,36,0.16)]'
                      : 'border-blush/50 shadow-[0_0_24px_rgba(246,203,212,0.3)]'
                  }`}
                />
                <div
                  className={`w-full h-full rounded-xl overflow-hidden border bg-canvas relative z-10 ${
                    isDay ? 'border-[#4A0F24]/30' : 'border-blush/45'
                  }`}
                >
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
                    className={`px-3 py-2 border font-mono text-[10px] tracking-[0.14em] uppercase text-left ${
                      isDay
                        ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] font-medium'
                        : 'border-blush/30 bg-[#4A0F24]/60 text-blush-light/95'
                    }`}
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
          <div
            className={`my-auto w-full max-w-[548px] ${
              isDay
                ? 'rounded-2xl border border-[#F6CBD4]/75 bg-[#FFF6F8]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)]'
                : ''
            }`}
          >
            <p
              className={`font-mono text-[10px] tracking-[0.22em] uppercase mb-1.5 ${
                isDay ? 'text-[#8F2D49]' : 'text-blush'
              }`}
            >
              03 · SATURN · CORE CAPABILITIES
            </p>
            <p
              className={`font-mono text-[11px] tracking-[0.16em] uppercase mb-3 ${
                isDay ? 'text-[#4A0F24]' : 'text-rose'
              }`}
            >
              MULTI-RING TECHNICAL ARSENAL
            </p>

            <h2
              className={`text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] mb-4 sm:whitespace-nowrap ${
                isDay ? 'text-[#4A0F24]' : 'text-white'
              }`}
            >
              Skills &amp; <span className="text-blush-gradient font-semibold">Stack.</span>
            </h2>

            {/* Full-Width Aligned 5-Tab Selector Strip */}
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
                      borderColor: isDay
                        ? isSel
                          ? '#4A0F24'
                          : 'rgba(74, 15, 36, 0.22)'
                        : isSel
                          ? sk.accent
                          : 'rgba(255,255,255,0.14)',
                      color: isDay
                        ? isSel
                          ? '#FFF1F4'
                          : '#4A0F24'
                        : isSel
                          ? '#130004'
                          : '#FFF1F4',
                      backgroundColor: isDay
                        ? isSel
                          ? '#4A0F24'
                          : 'rgba(255, 255, 255, 0.82)'
                        : isSel
                          ? sk.accent
                          : 'rgba(29, 0, 8, 0.78)',
                      boxShadow: isSel
                        ? isDay
                          ? '0 6px 18px rgba(74, 15, 36, 0.18)'
                          : `0 0 18px ${sk.glow}`
                        : 'none',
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
                    style={
                      isDay
                        ? {
                            borderColor: 'rgba(74, 15, 36, 0.25)',
                            backgroundColor: '#FFEAEE',
                            color: '#4A0F24',
                          }
                        : {
                            borderColor: `${activeSkill.accent}66`,
                            backgroundColor: `${activeSkill.accent}1A`,
                            color: activeSkill.accent,
                          }
                    }
                  >
                    <activeSkill.icon className="w-5 h-5" />
                  </span>
                  <h3
                    className={`text-base sm:text-xl font-display font-bold truncate ${
                      isDay ? 'text-[#4A0F24]' : 'text-white'
                    }`}
                  >
                    {activeSkill.title}
                  </h3>
                </div>
                <span
                  className={`font-mono text-[10px] tracking-[0.16em] shrink-0 tabular-nums ${
                    isDay ? 'text-[#6E3B49]' : 'text-blush/80'
                  }`}
                >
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
                    style={
                      isDay
                        ? {
                            borderColor: 'rgba(74, 15, 36, 0.25)',
                            color: '#4A0F24',
                            backgroundColor: '#FFEAEE',
                          }
                        : {
                            borderColor: `${activeSkill.accent}55`,
                            color: activeSkill.accent,
                          }
                    }
                    className={`px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-semibold tracking-wider uppercase ${
                      isDay ? '' : 'bg-black/35'
                    }`}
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
                      ? isDay
                        ? 'border-[#4A0F24] bg-white/95 shadow-[0_4px_14px_rgba(74,15,36,0.12)]'
                        : 'border-blush/75 bg-[#4A0F24]/90'
                      : isDay
                        ? 'border-[#4A0F24]/15 bg-white/65 hover:border-[#4A0F24]/45'
                        : 'border-white/15 bg-[#4A0F24]/45 hover:border-blush/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: isDay
                          ? selectedSkill === idx
                            ? '#4A0F24'
                            : '#8F2D49'
                          : sk.accent,
                        boxShadow: isDay ? 'none' : `0 0 8px ${sk.accent}`,
                      }}
                    />
                    <span
                      className={`font-mono text-[10px] uppercase tracking-wider truncate ${
                        isDay ? 'text-[#4A0F24]' : 'text-white/95'
                      }`}
                    >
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
          <div
            className={`my-auto w-full max-w-[548px] ${
              isDay
                ? 'rounded-2xl border border-[#F6CBD4]/75 bg-[#FFF6F8]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)]'
                : ''
            }`}
          >
            <p
              className={`font-mono text-[10px] tracking-[0.22em] uppercase mb-1.5 ${
                isDay ? 'text-[#8F2D49]' : 'text-rose'
              }`}
            >
              04 · MARS · SYSTEMS DEPLOYED
            </p>
            <p
              className={`font-mono text-[11px] tracking-[0.16em] uppercase mb-3 ${
                isDay ? 'text-[#4A0F24]' : 'text-blush'
              }`}
            >
              PRODUCTION LOGISTICS &amp; AI PLATFORMS
            </p>

            <h2
              className={`text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] mb-5 sm:whitespace-nowrap ${
                isDay ? 'text-[#4A0F24]' : 'text-white'
              }`}
            >
              Systems <span className="text-blush-gradient font-semibold">Deployed.</span>
            </h2>

            <ProjectsCarousel3D
              projects={PROJECTS_LIST}
              active={activeIndex === 3}
              themeMode={themeMode}
            />
          </div>
        </section>

        {/* ------------------------------------------------------------------
            STATION 05: JUPITER — GLOBAL INTELLIGENCE (CURRENT AFFAIRS, SUPPLY CHAIN, BUSINESS & OPS)
           ------------------------------------------------------------------ */}
        <section
          ref={(el) => {
            panelRefs.current[4] = el;
          }}
          aria-label="Global Intelligence — Jupiter"
          className="scrim-right absolute inset-0 flex flex-col items-end px-5 sm:px-8 lg:px-[5vw] pt-[104px] sm:pt-[118px] pb-[84px] sm:pb-[92px] overflow-y-auto"
          style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <GlobalIntelSection
            active={activeIndex === 4}
            onModalToggle={setIntelModalOpen}
            themeMode={themeMode}
          />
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
            <ArrivalMissionBoard themeMode={themeMode} />
          </div>

          {/* Vertically Centered Right Contact CTA Block (identical column alignment to Saturn & Jupiter) */}
          <div
            className={`my-auto w-full max-w-[548px] ${
              isDay
                ? 'rounded-2xl border border-[#F6CBD4]/75 bg-[#FFF6F8]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)]'
                : ''
            }`}
          >
            <p
              className={`font-mono text-[10px] tracking-[0.22em] uppercase mb-1.5 ${
                isDay ? 'text-[#8F2D49]' : 'text-rose'
              }`}
            >
              06 · NEPTUNE · FINAL ORBIT · CONTACT
            </p>
            <p
              className={`font-mono text-[11px] tracking-[0.16em] uppercase mb-3 ${
                isDay ? 'text-[#4A0F24]' : 'text-blush'
              }`}
            >
              READY FOR MISSION DEPLOYMENT
            </p>

            <h2
              className={`text-[clamp(30px,4vw,60px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] mb-4 sm:whitespace-nowrap ${
                isDay ? 'text-[#4A0F24]' : 'text-white'
              }`}
            >
              Initiate <span className="text-blush-gradient font-semibold">Contact.</span>
            </h2>

            <p className="text-sm sm:text-[15px] text-text-main/90 font-light leading-relaxed max-w-[490px] mb-6">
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
                className="h-11 px-5 py-0 border border-transparent shadow-[0_0_32px_rgba(45,201,42,0.42)]"
              >
                <Mail className="w-4 h-4 mr-2" />
                Transmit Message
                <ArrowUpRight className="w-4 h-4 ml-2" />
              </Button>

              <button
                type="button"
                onClick={() => scrollToStation(0)}
                className={`inline-flex items-center justify-center gap-1.5 h-11 px-5 border font-mono text-xs font-semibold uppercase tracking-[0.16em] transition-colors ${
                  isDay
                    ? 'border-[#4A0F24]/25 hover:border-[#4A0F24] bg-white/80 text-[#4A0F24] hover:bg-[#FFEAEE]'
                    : 'border-white/25 hover:border-blush bg-[#1D0008]/75 text-text-main hover:text-blush-light'
                }`}
              >
                Return to Sol <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-4 pt-4 border-t ${
                isDay ? 'border-[#4A0F24]/15' : 'border-white/12'
              }`}
            >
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
          themeMode={themeMode}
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
        {/* Right Minimal Planet Status + Day/Night Background Toggle + Penguin/Antarctic Companion Switcher */}
        <div
          className={`${
            inspectedPlanet ? 'pointer-events-none' : 'pointer-events-auto'
          } flex items-center rounded-full border backdrop-blur-md divide-x text-[10px] font-mono tracking-[0.16em] uppercase transition-colors ${
            isDay
              ? 'border-[#4A0F24]/20 bg-[#FFF6F8]/85 divide-[#4A0F24]/15 shadow-[0_6px_24px_rgba(74,15,36,0.12)]'
              : 'border-blush/25 bg-[#1D0008]/85 divide-blush/20 shadow-[0_6px_24px_rgba(0,0,0,0.45)]'
          }`}
        >
          <div className="flex items-center gap-2 px-3 py-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: isDay ? '#8F2D49' : PLANET_SECTORS[activeIndex].color,
                boxShadow: isDay ? 'none' : `0 0 8px ${PLANET_SECTORS[activeIndex].color}`,
              }}
            />
            <span className={`hidden md:inline ${isDay ? 'text-[#4A0F24] font-semibold' : 'text-blush-light'}`}>
              {PLANET_SECTORS[activeIndex].shortLabel}
            </span>
            <span ref={telemetryRef} className={activeIndex === 0 ? 'hidden' : 'text-text-muted'}>
              0.00 AU · IN ORBIT
            </span>
          </div>

          <button
            type="button"
            onClick={toggleThemeMode}
            aria-label={isDay ? 'Switch to night background view' : 'Switch to day background view'}
            title={isDay ? 'Switch to Night view' : 'Switch to Day view'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 transition-colors whitespace-nowrap font-semibold ${
              isDay
                ? 'text-[#4A0F24] hover:text-[#8F2D49]'
                : 'text-blush hover:text-white'
            }`}
          >
            {isDay ? (
              <>
                <Sun className="w-3 h-3" />
                <span>DAY</span>
              </>
            ) : (
              <>
                <Moon className="w-3 h-3" />
                <span>NIGHT</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={cycleCompanion}
            title="Switch cursor companion (Penguin / Antarctic / Ghost / Off)"
            className={`px-3 py-1.5 transition-colors whitespace-nowrap ${
              companionMode === 'antarctic'
                ? isDay
                  ? 'text-[#0E6A73] hover:text-[#4A0F24]'
                  : 'text-[#58FFF5] hover:text-white'
                : isDay
                  ? 'text-[#4A0F24] hover:text-[#8F2D49]'
                  : 'text-blush hover:text-white'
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
          <summary
            className={`list-none cursor-pointer px-3 py-1.5 border backdrop-blur-md font-mono text-[10px] font-semibold tracking-[0.16em] uppercase select-none transition-colors ${
              isDay
                ? 'border-[#4A0F24]/30 bg-[#FFF6F8]/90 text-[#4A0F24] hover:border-[#4A0F24] hover:bg-[#FFEAEE]'
                : 'border-blush/55 bg-[#1D0008]/90 text-blush-light hover:border-blush hover:text-white'
            }`}
          >
            SECTORS ▾
          </summary>
          <div
            className={`absolute right-0 mt-1.5 w-60 border backdrop-blur-xl py-1.5 ${
              isDay
                ? 'border-[#4A0F24]/20 bg-[#FFF6F8]/95 shadow-[0_16px_44px_rgba(74,15,36,0.16)]'
                : 'border-blush/30 bg-[#4A0F24]/95 shadow-[0_16px_44px_rgba(0,0,0,0.78)]'
            }`}
          >
            {PLANET_SECTORS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollToStation(idx)}
                className={`w-full px-3.5 py-2 flex items-center justify-between gap-4 text-left font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                  activeIndex === idx
                    ? isDay
                      ? 'bg-[#FFEAEE] text-[#4A0F24] font-semibold'
                      : 'bg-blush/15 text-blush-light font-semibold'
                    : isDay
                      ? 'text-[#6E3B49] hover:bg-[#FFEAEE]/60 hover:text-[#4A0F24]'
                      : 'text-text-muted hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: isDay ? '#8F2D49' : s.color,
                      boxShadow: isDay ? 'none' : `0 0 8px ${s.color}`,
                    }}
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
          className={`shrink-0 px-3 py-1.5 border backdrop-blur-md font-mono text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors ${
            isDay
              ? 'border-[#4A0F24]/25 bg-white/85 text-[#4A0F24] hover:border-[#8F2D49] hover:text-[#8F2D49]'
              : 'border-white/18 bg-[#1D0008]/85 text-text-main hover:border-rose hover:text-rose'
          }`}
        >
          PROJECTS
        </button>

        <button
          type="button"
          onClick={() => scrollToStation(5)}
          className="shrink-0 px-3.5 py-1.5 bg-kelly hover:bg-kelly-light font-mono text-[10px] font-bold tracking-[0.16em] text-[#4A0F24] uppercase transition-colors shadow-[0_0_20px_rgba(45,201,42,0.38)]"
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
        themeMode={themeMode}
      />

      {/* ====================================================================
          LAYER 7 (z-55..58): KYH.IO GILDED CURSOR + PHYSICS COMPANION
         ==================================================================== */}
      <CustomCursor
        companionMode={companionMode}
        suppressCompanion={Boolean(inspectedPlanet) || intelModalOpen}
      />
    </div>
  );
}

import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { motion, useScroll, useSpring, AnimatePresence } from 'framer-motion';
import {
  Code,
  Mail,
  ExternalLink,
  Package,
  BarChart2,
  Brain,
  Wrench,
  FileSpreadsheet,
  MessageSquare,
  ChevronRight,
  Orbit,
  X,
  Pause,
  Play,
} from 'lucide-react';
import { IridiumCard } from './components/IridiumCard';
import { ElementalUniverse } from './components/ElementalUniverse';
import { ProjectsCarousel3D } from './components/ProjectsCarousel3D';
import { PlanetNav, PLANET_SECTORS } from './components/PlanetNav';
import { Button } from './components/Button';
import { CustomCursor } from './components/CustomCursor';

const SectorTag = ({ number, planet, color = '#FF6B1A', gradient }) => (
  <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface/80 backdrop-blur-md border border-cosmic-orange/30 mb-4 shadow-[0_0_20px_rgba(255,107,26,0.18)]">
    <span
      className="w-3 h-3 rounded-full"
      style={{
        background: gradient || `radial-gradient(circle at 30% 30%, #FFF5E6, ${color} 60%, #1A0A12 100%)`,
        boxShadow: `0 0 10px ${color}`,
      }}
    />
    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-cosmic-amber">
      Sector {number} · {planet}
    </span>
  </div>
);

const TopNav = ({ activeSection, interactiveSolarMode, onToggleSolarMode }) => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  return (
    <>
      {/* Top Solar Scroll Progress Line */}
      {!interactiveSolarMode && (
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[2px] origin-left z-[60] bg-gradient-to-r from-cosmic-amber via-cosmic-orange to-cosmic-coral shadow-[0_0_12px_rgba(255,107,26,0.9)]"
        />
      )}

      <header className="fixed top-0 left-0 w-full z-50 flex items-center justify-between px-4 md:px-10 py-4 md:py-5 bg-gradient-to-b from-canvas/90 via-canvas/45 to-transparent pointer-events-none gap-3">
        {/* Interactive 3D Solar System View Toggle */}
        <button
          onClick={onToggleSolarMode}
          className={`pointer-events-auto inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider backdrop-blur-xl border transition-all whitespace-nowrap ${
            interactiveSolarMode
              ? 'bg-gradient-to-r from-cosmic-orange to-cosmic-coral border-cosmic-amber/70 text-white shadow-[0_0_24px_rgba(255,107,26,0.65)]'
              : 'bg-[#100A18]/80 border-cosmic-orange/35 text-cosmic-amber hover:border-cosmic-amber hover:bg-cosmic-orange/20 hover:shadow-solar'
          }`}
        >
          {interactiveSolarMode ? (
            <>
              <X className="w-3.5 h-3.5" />
              Back to Portfolio
            </>
          ) : (
            <>
              <Orbit className="w-3.5 h-3.5 animate-spin-slow" />
              <span>3D Solar View</span>
            </>
          )}
        </button>

        {!interactiveSolarMode && (
          <nav className="pointer-events-auto flex items-center gap-1 sm:gap-2 md:gap-3 bg-[#100A18]/75 px-3 sm:px-5 py-2 rounded-full border border-cosmic-orange/25 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_20px_rgba(255,107,26,0.12)] overflow-x-auto max-w-full">
            {PLANET_SECTORS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`relative px-2.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-display font-bold uppercase tracking-widest transition-colors whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-text-muted hover:text-cosmic-amber'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-cosmic-orange/90 to-cosmic-coral/85 shadow-[0_0_18px_rgba(255,107,26,0.6)] -z-10"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    />
                  )}
                  {item.label}
                </a>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
};

const SOLAR_LEGEND = [
  { name: 'Sun', color: '#FF9E2C' },
  { name: 'Mercury', color: '#A8A096' },
  { name: 'Venus', color: '#E8C688' },
  { name: 'Earth', color: '#2E86DE' },
  { name: 'Mars', color: '#CE5A2C' },
  { name: 'Jupiter', color: '#D49A6A' },
  { name: 'Saturn', color: '#E0C28A' },
  { name: 'Uranus', color: '#8BE6F0' },
  { name: 'Neptune', color: '#346EE8' },
];

const SolarSystemHUD = ({ solarSpeed, setSolarSpeed }) => (
  <div className="fixed bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      className="w-full max-w-3xl pointer-events-auto"
    >
      <div className="bg-[#0D0814]/82 backdrop-blur-xl border border-cosmic-orange/35 rounded-2xl px-4 sm:px-6 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.7),0_0_28px_rgba(255,107,26,0.18)] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-cosmic-amber uppercase tracking-widest">
            <Orbit className="w-4 h-4 text-cosmic-orange shrink-0" />
            <span>Real-World 3D Solar System · Drag to Rotate · Scroll to Zoom</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSolarSpeed((s) => (s === 0 ? 1 : 0))}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-cosmic-orange/25 border border-white/15 text-xs font-mono text-white flex items-center gap-1 transition-colors"
              aria-label={solarSpeed === 0 ? 'Play orbit' : 'Pause orbit'}
            >
              {solarSpeed === 0 ? <Play className="w-3 h-3 text-cosmic-amber" /> : <Pause className="w-3 h-3 text-cosmic-amber" />}
              {solarSpeed === 0 ? 'Play' : 'Pause'}
            </button>
            {[0.5, 1, 2.5].map((spd) => (
              <button
                key={spd}
                onClick={() => setSolarSpeed(spd)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                  solarSpeed === spd
                    ? 'bg-cosmic-orange/85 border-cosmic-amber text-white shadow-solar'
                    : 'bg-white/5 border-white/10 text-text-muted hover:text-white hover:border-cosmic-orange/40'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>

        {/* Real Planet Color Legend */}
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-x-3 gap-y-1.5 pt-2 border-t border-white/10">
          {SOLAR_LEGEND.map((p) => (
            <div key={p.name} className="inline-flex items-center gap-1.5 text-[11px] font-mono text-text-main/85">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: p.color, boxShadow: `0 0 8px ${p.color}` }}
              />
              <span>{p.name}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  </div>
);

const Hero = () => {
  return (
    <section id="home" className="min-h-[100svh] w-full relative overflow-hidden px-4 pt-24 pb-10">
      {/* Subtle Ambient Solar Nebula Glow */}
      <div className="absolute -top-24 -left-24 w-[480px] h-[480px] bg-cosmic-orange/15 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[360px] h-[360px] bg-cosmic-coral/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="absolute top-28 md:top-36 right-6 md:right-16 lg:right-20 z-10 text-right pointer-events-none flex flex-col items-end max-w-2xl">
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <SectorTag number="01" planet="Solar System" color="#FF8C1A" gradient={PLANET_SECTORS[0].gradient} />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl sm:text-7xl md:text-[6.2vw] font-display font-black leading-[0.95] uppercase tracking-tighter text-solar-gradient drop-shadow-[0_0_28px_rgba(255,107,26,0.45)]"
        >
          Anas <br className="md:hidden" /> Latheef
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-5 px-4 py-2 rounded-full bg-black/45 backdrop-blur-md border border-cosmic-orange/30 text-xs sm:text-sm md:text-lg text-cosmic-amber font-bold tracking-[0.2em] uppercase shadow-[0_0_24px_rgba(255,107,26,0.22)]"
        >
          Logistics, Inventory &amp; AI Specialist
        </motion.p>
      </div>

      {/* Animated Orbital Scroll Cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 1 }}
        className="absolute bottom-16 md:bottom-10 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 text-cosmic-amber/80"
      >
        <div className="w-[2px] h-14 md:h-16 bg-white/10 overflow-hidden relative rounded-full">
          <motion.div
            className="w-full h-1/2 bg-gradient-to-b from-cosmic-amber via-cosmic-orange to-cosmic-coral absolute top-0 shadow-[0_0_10px_#FF6B1A]"
            animate={{ y: [0, 64] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
          />
        </div>
      </motion.div>
    </section>
  );
};

const SkillsAndAbout = () => (
  <div className="relative z-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
    {/* About Subsection — Sector 02: Ignis Terra */}
    <section id="about" className="pt-24 pb-16 md:pb-24 scroll-mt-16">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.85, rotateY: 35 }}
        whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, type: 'spring', bounce: 0.35 }}
        className="relative w-52 h-52 sm:w-64 sm:h-64 md:w-80 md:h-80 mx-auto md:mx-0"
      >
        {/* Rotating Solar Orbital Ring Around Profile */}
        <div className="absolute inset-[-10%] rounded-full border border-dashed border-cosmic-orange/40 animate-spin-slow pointer-events-none" />
        <div className="absolute inset-[-5%] rounded-2xl border border-cosmic-orange/50 animate-pulse-glow shadow-[0_0_35px_rgba(255,107,26,0.3)]" />
        <div className="absolute inset-[-2%] rounded-2xl border border-cosmic-amber/30" />

        <div className="w-full h-full rounded-2xl overflow-hidden border-2 border-cosmic-orange/40 shadow-[0_0_45px_rgba(255,107,26,0.28)] relative z-10 bg-canvas group">
          <img
            src="/legacy/profile.jpg"
            alt="Anas Latheef"
            className="w-full h-full object-cover filter contrast-115 saturate-90 group-hover:saturate-110 group-hover:scale-105 transition-all duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-cosmic-orange/20 via-transparent to-cosmic-amber/10 pointer-events-none" />
        </div>
      </motion.div>

      <div>
        <SectorTag number="02" planet="Earth" color="#2E86DE" gradient={PLANET_SECTORS[1].gradient} />
        <motion.h2
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="text-3xl md:text-5xl font-display font-bold mb-6 text-white uppercase"
        >
          About <span className="text-ember-gradient drop-shadow-[0_0_16px_rgba(255,107,26,0.65)]">Me</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-text-main/95 text-base md:text-lg leading-relaxed border-l-2 border-cosmic-orange pl-5 md:pl-6 bg-surface/70 backdrop-blur-xl p-5 rounded-r-2xl border-y border-r border-cosmic-orange/15 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
        >
          As a self-taught Inventory Leader, I&apos;ve mastered the art of organizing, scaling, and optimizing complex supply chains. Bridging the gap between traditional logistics and cutting-edge artificial intelligence to build smarter, faster, and highly reactive systems.
        </motion.p>
      </div>
      </div>
    </section>

    {/* Skills Subsection — Sector 03: Aurelia Ring */}
    <section id="skills" className="py-16 md:py-24 scroll-mt-20">
      <div className="mb-8">
        <SectorTag number="03" planet="Saturn" color="#D9BC84" gradient={PLANET_SECTORS[2].gradient} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-auto md:auto-rows-[255px]">
        <IridiumCard className="md:col-span-2 lg:col-span-2 flex flex-col justify-between" glowColor="rgba(255, 107, 26, 0.35)">
          <div>
            <div className="inline-flex p-2.5 rounded-xl bg-cosmic-orange/15 border border-cosmic-orange/30 mb-4">
              <Brain className="h-7 w-7 text-cosmic-amber" />
            </div>
            <h3 className="text-xl md:text-2xl font-display font-bold mb-2 text-white">AI Automation</h3>
            <p className="text-text-main/90 text-sm md:text-base">
              Deploying intelligent bots powered by Advanced AI (Anthropic, Claude, Gemini, OpenAI, Meta), automated data flow, and predictive analytics.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap mt-6">
            {['OpenAI', 'Claude', 'Gemini', 'Python', 'Zapier'].map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-cosmic-orange/15 border border-cosmic-orange/35 text-xs font-mono font-bold text-cosmic-amber shadow-[0_0_12px_rgba(255,107,26,0.18)]"
              >
                {tag}
              </span>
            ))}
          </div>
        </IridiumCard>

        <IridiumCard className="flex flex-col justify-between" glowColor="rgba(255, 61, 90, 0.35)">
          <div>
            <div className="inline-flex p-2.5 rounded-xl bg-cosmic-coral/15 border border-cosmic-coral/35 mb-4">
              <Package className="h-7 w-7 text-cosmic-coral" />
            </div>
            <h3 className="text-xl font-display font-bold mb-2 text-white">Inventory Management</h3>
            <p className="text-text-main/90 text-sm">
              Demand planning, stock optimization, warehouse layout design, and supply chain synergy.
            </p>
          </div>
        </IridiumCard>

        <IridiumCard className="flex flex-col justify-between" glowColor="rgba(255, 184, 77, 0.35)">
          <div>
            <div className="inline-flex p-2.5 rounded-xl bg-cosmic-amber/15 border border-cosmic-amber/35 mb-4">
              <BarChart2 className="h-7 w-7 text-cosmic-amber" />
            </div>
            <h3 className="text-xl font-display font-bold mb-2 text-white">Logistics Strategy</h3>
            <p className="text-text-main/90 text-sm">
              Routing, fleet management, cost reduction, and process streamlining from end to end.
            </p>
          </div>
        </IridiumCard>

        <IridiumCard className="flex flex-col justify-between" glowColor="rgba(24, 224, 209, 0.32)">
          <div>
            <div className="inline-flex p-2.5 rounded-xl bg-cosmic-teal/15 border border-cosmic-teal/35 mb-4">
              <Wrench className="h-7 w-7 text-cosmic-teal" />
            </div>
            <h3 className="text-xl font-display font-bold mb-2 text-white">Tech Stack &amp; Tools</h3>
            <p className="text-text-main/90 text-sm">
              ERP Systems (Odoo, Zoho), Warehouse Management Systems (WMS), IMS, Next-Gen SaaS APIs.
            </p>
          </div>
        </IridiumCard>

        <IridiumCard className="flex flex-col justify-between md:col-span-2 lg:col-span-1" glowColor="rgba(255, 107, 26, 0.35)">
          <div>
            <div className="inline-flex p-2.5 rounded-xl bg-cosmic-orange/15 border border-cosmic-orange/35 mb-4">
              <FileSpreadsheet className="h-7 w-7 text-cosmic-orange" />
            </div>
            <h3 className="text-xl font-display font-bold mb-2 text-white">Data Analysis &amp; BI</h3>
            <p className="text-text-main/90 text-sm">
              Advanced Microsoft Excel (Power Pivot, XLOOKUP), Power BI, KPI Dashboarding.
            </p>
          </div>
        </IridiumCard>
      </div>
    </section>
  </div>
);

const ProjectsSlideshow = () => {
  const projects = [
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

  return (
    <section id="projects" className="py-16 md:py-20 relative z-10 w-full overflow-hidden scroll-mt-16">
      {/* Subtle Solar Stage Backglow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[300px] bg-cosmic-orange/12 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <SectorTag number="04" planet="Mars" color="#CE5A2C" gradient={PLANET_SECTORS[3].gradient} />
        <h2 className="text-3xl md:text-5xl font-display font-bold uppercase text-white">
          Systems <span className="text-ember-gradient drop-shadow-[0_0_16px_rgba(255,107,26,0.65)]">Deployed</span>
        </h2>
      </div>

      <ProjectsCarousel3D projects={projects} />
    </section>
  );
};

const Articles = () => {
  const articles = [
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

  return (
    <section id="articles" className="py-24 relative z-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <SectorTag number="05" planet="Jupiter" color="#C98A55" gradient={PLANET_SECTORS[4].gradient} />
          <h2 className="text-3xl md:text-5xl font-display font-bold uppercase text-white">
            Latest <span className="text-ember-gradient drop-shadow-[0_0_16px_rgba(255,184,77,0.6)]">Articles</span>
          </h2>
        </div>
        <a
          href="/articles/index.html"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-sm font-bold text-cosmic-amber hover:text-white uppercase tracking-wider transition-all border border-cosmic-orange/45 px-5 py-2.5 rounded-full bg-cosmic-orange/10 hover:bg-cosmic-orange/30 hover:shadow-solar"
        >
          View All 25 Articles <ChevronRight className="ml-1 h-4 w-4" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {articles.map((art, i) => (
          <a key={i} href={art.link} target="_blank" rel="noopener noreferrer" className="block group">
            <IridiumCard
              className="cursor-pointer h-full"
              glowColor={i % 2 === 0 ? 'rgba(255, 107, 26, 0.34)' : 'rgba(255, 184, 77, 0.3)'}
            >
              <span className="inline-block px-3 py-1 rounded-full bg-cosmic-orange/15 border border-cosmic-orange/30 text-[11px] font-mono font-bold text-cosmic-amber mb-4 uppercase tracking-widest">
                {art.cat}
              </span>
              <h3 className="text-xl font-display font-bold text-white mb-4 group-hover:text-cosmic-amber transition-colors leading-snug">
                {art.title}
              </h3>
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-cosmic-orange/15">
                <span className="text-sm text-text-muted">{art.read}</span>
                <ExternalLink className="h-5 w-5 text-cosmic-orange group-hover:text-cosmic-amber group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </IridiumCard>
          </a>
        ))}
      </div>
    </section>
  );
};

const Footer = () => (
  <footer
    id="contact"
    className="py-24 relative z-10 border-t border-cosmic-orange/25 mt-24 overflow-hidden bg-gradient-to-b from-transparent via-[#05040A]/45 to-[#05040A]/80"
  >
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-[2px] bg-gradient-to-r from-transparent via-cosmic-orange to-transparent opacity-80" />
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-40 bg-cosmic-orange/15 blur-[110px] rounded-full pointer-events-none" />

    <div className="text-center max-w-3xl mx-auto space-y-8 px-4 relative z-10">
      <div className="flex justify-center">
        <SectorTag number="06" planet="Neptune" color="#346EE8" gradient={PLANET_SECTORS[5].gradient} />
      </div>

      <h2 className="text-3xl md:text-5xl font-display font-black uppercase tracking-tighter text-white">
        Initiate <span className="text-ember-gradient drop-shadow-[0_0_18px_rgba(255,107,26,0.7)]">Contact</span>
      </h2>
      <p className="text-text-main/90 text-sm md:text-base max-w-xl mx-auto">
        Ready to synthesize logistics and artificial intelligence for your operations? Transmit a message to my secure terminal.
      </p>

      <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4 items-center">
        <Button
          variant="primary"
          onClick={() =>
            window.open(
              'https://docs.google.com/forms/u/0/d/e/1FAIpQLSf1ympkMUXgh4KR5ll1M7aBzLGDx3RIGP2Wwr80wPJjQpOSeg/viewform',
              '_blank'
            )
          }
          className="bg-gradient-to-r from-cosmic-orange via-cosmic-coral to-cosmic-orange text-white hover:brightness-110 shadow-[0_0_30px_rgba(255,107,26,0.45)] w-full sm:w-auto font-display font-bold uppercase tracking-wider px-8 py-4"
        >
          <Mail className="mr-2 h-4 w-4" /> Transmit Message
        </Button>
      </div>

      <div className="flex justify-center gap-6 pt-10">
        <a
          href="https://github.com/anaslatheef369-coder"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className="p-3.5 rounded-full bg-surface border border-cosmic-orange/25 text-white hover:text-cosmic-amber hover:border-cosmic-amber hover:shadow-solar transition-all transform hover:scale-110"
        >
          <Code className="h-7 w-7" />
        </a>
        <a
          href="https://wa.me/971564878321"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="p-3.5 rounded-full bg-surface border border-cosmic-orange/25 text-white hover:text-cosmic-teal hover:border-cosmic-teal hover:shadow-[0_0_24px_rgba(24,224,209,0.4)] transition-all transform hover:scale-110"
        >
          <MessageSquare className="h-7 w-7" />
        </a>
      </div>

      <p className="pt-8 text-xs text-text-muted/60 font-mono uppercase tracking-widest">
        System Operational // Anas Latheef © 2026
      </p>
    </div>
  </footer>
);

export default function App() {
  const [activeSection, setActiveSection] = useState('home');
  const [interactiveSolarMode, setInteractiveSolarMode] = useState(false);
  const [solarSpeed, setSolarSpeed] = useState(1);

  useEffect(() => {
    const sectionIds = PLANET_SECTORS.map((s) => s.id);

    const handleScroll = () => {
      const scrollMarker = window.innerHeight * 0.35;
      let current = sectionIds[0];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= scrollMarker) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') setInteractiveSolarMode(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  return (
    <div className="relative min-h-screen bg-canvas selection:bg-cosmic-orange/40 selection:text-white font-sans text-text-main pb-16 md:pb-0">
      {/* Global 3D Real-World Solar System & Planetary Universe */}
      <div
        className={`fixed inset-0 ${
          interactiveSolarMode
            ? 'z-30 pointer-events-auto cursor-grab active:cursor-grabbing'
            : 'z-0 pointer-events-none'
        }`}
      >
        <Canvas camera={{ position: [0, 0, 6.5], fov: 50 }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <ElementalUniverse
              interactiveSolarMode={interactiveSolarMode}
              solarSpeed={solarSpeed}
            />
          </Suspense>
        </Canvas>
      </div>

      {/* Subtle Cosmic Noise Overlay */}
      <div className="fixed inset-0 z-[1] pointer-events-none bg-noise opacity-50" />

      {!interactiveSolarMode && <CustomCursor />}
      <TopNav
        activeSection={activeSection}
        interactiveSolarMode={interactiveSolarMode}
        onToggleSolarMode={() => setInteractiveSolarMode((v) => !v)}
      />
      {!interactiveSolarMode && <PlanetNav activeSection={activeSection} />}

      <AnimatePresence>
        {interactiveSolarMode && (
          <SolarSystemHUD solarSpeed={solarSpeed} setSolarSpeed={setSolarSpeed} />
        )}
      </AnimatePresence>

      <main
        className={`relative z-10 transition-opacity duration-500 ${
          interactiveSolarMode ? 'opacity-0 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        <Hero />
        <SkillsAndAbout />
        <ProjectsSlideshow />
        <Articles />
        <Footer />
      </main>
    </div>
  );
}

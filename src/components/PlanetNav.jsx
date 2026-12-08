import React from 'react';
import { motion } from 'framer-motion';

export const PLANET_SECTORS = [
  {
    id: 'home',
    label: 'Home',
    planet: 'Solar System',
    color: '#FF8C1A',
    gradient: 'radial-gradient(circle at 30% 30%, #FFF6C4, #FF9E2C 52%, #C93B06 100%)',
  },
  {
    id: 'about',
    label: 'About',
    planet: 'Earth',
    color: '#2E86DE',
    gradient: 'radial-gradient(circle at 32% 30%, #8FD3FE 0%, #2E86DE 45%, #2D7A4D 72%, #0B2559 100%)',
  },
  {
    id: 'skills',
    label: 'Skills',
    planet: 'Saturn',
    color: '#D9BC84',
    gradient: 'radial-gradient(circle at 32% 28%, #F4E6C2, #D6B474 58%, #8A6B3B 100%)',
  },
  {
    id: 'projects',
    label: 'Projects',
    planet: 'Mars',
    color: '#CE5A2C',
    gradient: 'radial-gradient(circle at 30% 30%, #E89668, #C1440E 58%, #631F0B 100%)',
  },
  {
    id: 'articles',
    label: 'Articles',
    planet: 'Jupiter',
    color: '#C98A55',
    gradient: 'linear-gradient(155deg, #E6D2B8 0%, #B86538 35%, #E3C9A8 55%, #A6522C 78%, #6E3A22 100%)',
  },
  {
    id: 'contact',
    label: 'Contact',
    planet: 'Neptune',
    color: '#346EE8',
    gradient: 'radial-gradient(circle at 30% 28%, #9EC9FF, #2B62D9 55%, #0F2366 100%)',
  },
];

export const PlanetNav = ({ activeSection }) => {
  return (
    <aside
      aria-label="Planetary section navigation"
      className="fixed right-3 lg:right-5 top-1/2 -translate-y-1/2 z-40 hidden xl:flex flex-col items-end gap-4"
    >
      {/* Subtle vertical orbital track */}
      <div className="absolute right-[9px] top-2 bottom-2 w-[1px] bg-gradient-to-b from-cosmic-orange/15 via-cosmic-amber/35 to-blue-400/25 pointer-events-none" />

      {PLANET_SECTORS.map((sector) => {
        const isActive = activeSection === sector.id;
        return (
          <a
            key={sector.id}
            href={`#${sector.id}`}
            aria-label={`${sector.label} — ${sector.planet}`}
            className="group relative flex items-center gap-3 py-0.5"
          >
            {/* Hover-only Tooltip (never blocks content) */}
            <span className="pointer-events-none px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider backdrop-blur-md border transition-all duration-200 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 bg-black/80 border-cosmic-orange/45 text-cosmic-amber shadow-solar">
              {sector.planet}
            </span>

            {/* Miniature Realistic Planet Orb */}
            <span className="relative flex items-center justify-center w-5 h-5">
              {isActive && (
                <motion.span
                  layoutId="activePlanetHalo"
                  className="absolute inset-[-4px] rounded-full border border-cosmic-amber/85"
                  style={{ boxShadow: `0 0 14px ${sector.color}` }}
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                />
              )}
              <span
                className="w-3.5 h-3.5 rounded-full transition-transform duration-300 group-hover:scale-125"
                style={{
                  background: sector.gradient,
                  boxShadow: isActive ? `0 0 12px ${sector.color}` : 'none',
                }}
              />
            </span>
          </a>
        );
      })}
    </aside>
  );
};

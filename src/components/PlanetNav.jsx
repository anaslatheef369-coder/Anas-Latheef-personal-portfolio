import React from 'react';
import { motion } from 'framer-motion';

export const PLANET_SECTORS = [
  { id: 'home', label: 'Home', planet: 'Solaris Prime', color: '#FF6B1A', ring: '#FFB84D' },
  { id: 'about', label: 'About', planet: 'Ignis Terra', color: '#FF3D5A', ring: '#FF6B1A' },
  { id: 'skills', label: 'Skills', planet: 'Aurelia Ring', color: '#FFB84D', ring: '#FF8C32' },
  { id: 'projects', label: 'Projects', planet: 'Forge Nexus', color: '#FF5A1F', ring: '#18E0D1' },
  { id: 'articles', label: 'Articles', planet: 'Nebula Horizon', color: '#FF6B8B', ring: '#9B7BFF' },
  { id: 'contact', label: 'Contact', planet: 'Nova Beacon', color: '#18E0D1', ring: '#FF6B1A' },
];

export const PlanetNav = ({ activeSection }) => {
  return (
    <aside
      aria-label="Planetary section navigation"
      className="fixed right-3 lg:right-5 top-1/2 -translate-y-1/2 z-40 hidden xl:flex flex-col items-end gap-4"
    >
      {/* Subtle vertical orbital track */}
      <div className="absolute right-[9px] top-2 bottom-2 w-[1px] bg-gradient-to-b from-cosmic-orange/10 via-cosmic-orange/40 to-cosmic-teal/20 pointer-events-none" />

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
            <span
              className="pointer-events-none px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider backdrop-blur-md border transition-all duration-200 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 bg-black/80 border-cosmic-orange/45 text-cosmic-amber shadow-solar"
            >
              {sector.planet}
            </span>

            {/* Miniature Glowing Planet Orb */}
            <span className="relative flex items-center justify-center w-5 h-5">
              {isActive && (
                <motion.span
                  layoutId="activePlanetHalo"
                  className="absolute inset-[-4px] rounded-full border border-cosmic-amber/80"
                  style={{ boxShadow: `0 0 14px ${sector.color}` }}
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                />
              )}
              <span
                className="w-3 h-3 rounded-full transition-transform duration-300 group-hover:scale-125"
                style={{
                  background: `radial-gradient(circle at 30% 30%, #FFF3E0, ${sector.color} 55%, #160A14 100%)`,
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

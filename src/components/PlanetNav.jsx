import React from 'react';

export const PLANET_SECTORS = [
  {
    id: 'home',
    number: '01',
    label: 'Home',
    shortLabel: 'HOME',
    planet: 'Solar System',
    kicker: 'HOME',
    au: 0.0,
    align: 'left',
    spacerVh: 240,
    color: '#FFD24C', // Signature Candy Golden
    gradient: 'radial-gradient(circle at 30% 30%, #FFF7CC, #FFD24C 52%, #FF8C42 100%)',
  },
  {
    id: 'about',
    number: '02',
    label: 'About',
    shortLabel: 'EARTH',
    planet: 'Earth',
    kicker: 'HABITABLE ZONE · IDENTITY',
    au: 1.0,
    align: 'left',
    spacerVh: 265,
    color: '#57B8FF', // Candy Cotton-Sky Blue
    gradient: 'radial-gradient(circle at 32% 30%, #B8E4FF 0%, #57B8FF 48%, #38F2D6 78%, #1B4F9C 100%)',
  },
  {
    id: 'skills',
    number: '03',
    label: 'Skills',
    shortLabel: 'SATURN',
    planet: 'Saturn',
    kicker: 'CASSINI RINGS · CAPABILITIES',
    au: 9.58,
    align: 'right',
    spacerVh: 280,
    color: '#FFD24C', // Signature Candy Golden
    gradient: 'radial-gradient(circle at 32% 28%, #FFF6C4, #FFD24C 56%, #E08E26 100%)',
  },
  {
    id: 'projects',
    number: '04',
    label: 'Projects',
    shortLabel: 'MARS',
    planet: 'Mars',
    kicker: 'RED FRONTIER · DEPLOYED SYSTEMS',
    au: 1.52,
    align: 'left',
    spacerVh: 280,
    color: '#FF5C8D', // Candy Strawberry Rose
    gradient: 'radial-gradient(circle at 30% 30%, #FFB0C8, #FF5C8D 55%, #B82954 100%)',
  },
  {
    id: 'intel',
    number: '05',
    label: 'Global Intel',
    shortLabel: 'JUPITER',
    planet: 'Jupiter',
    kicker: 'CURRENT AFFAIRS · SUPPLY CHAIN & OPS',
    au: 5.2,
    align: 'right',
    spacerVh: 265,
    color: '#FF8C42', // Candy Tangerine
    gradient: 'linear-gradient(155deg, #FFE4B8 0%, #FF8C42 40%, #FFD24C 60%, #FF5C8D 95%)',
  },
  {
    id: 'contact',
    number: '06',
    label: 'Contact',
    shortLabel: 'NEPTUNE',
    planet: 'Neptune',
    kicker: 'FINAL ORBIT · TRANSMISSION',
    au: 30.07,
    align: 'right',
    spacerVh: 245,
    color: '#9B87FF', // Candy Grape-Periwinkle
    gradient: 'radial-gradient(circle at 30% 28%, #D8D0FF, #9B87FF 55%, #4A38B8 100%)',
  },
];

export const PlanetNav = ({ activeIndex, progressFillRef, onSelectStation, hidden = false }) => {
  const total = PLANET_SECTORS.length;

  return (
    <nav
      aria-label="Planetary Orbital Progress Rail"
      className={`fixed bottom-0 left-0 right-0 z-40 h-[74px] pointer-events-none select-none flex items-center transition-opacity duration-300 ${
        hidden ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(0deg, rgba(7,5,14,0.95) 0%, rgba(7,5,14,0.68) 62%, rgba(7,5,14,0) 100%)',
      }}
    >
      <div
        className={`relative w-full px-5 sm:px-8 lg:px-[5vw] ${
          hidden ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {/* Inner padded track so outer labels ("01 HOME", "06 NEPTUNE") sit dead-center beneath their dots */}
        <div className="px-6 sm:px-9">
          {/* Track Base Line */}
          <div className="relative h-[2px] w-full bg-white/12 rounded-full">
            {/* Pixel-exact full-width multi-stop candy gradient revealed via clip-path */}
            <div
              ref={progressFillRef}
              className="absolute inset-0 rounded-full will-change-[clip-path]"
              style={{
                clipPath: 'inset(0 100% 0 0)',
                background:
                  'linear-gradient(90deg, #FFD24C 0%, #57B8FF 20%, #FFD24C 40%, #FF5C8D 60%, #FF8C42 80%, #9B87FF 100%)',
                boxShadow: '0 0 12px rgba(255, 210, 76, 0.7)',
              }}
            />

            {/* 6 Interactive Planet Node Stops */}
            {PLANET_SECTORS.map((sector, idx) => {
              const pct = (idx / (total - 1)) * 100;
              const isActive = activeIndex === idx;
              const isPassed = idx <= activeIndex;

              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => onSelectStation(idx)}
                  aria-label={`Warp to ${sector.number} ${sector.planet} — ${sector.label}`}
                  style={{ left: `${pct}%` }}
                  className="group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus:outline-none py-3 px-2"
                >
                  {/* Glowing Circular Planet Node */}
                  <span
                    className={`block rounded-full transition-all duration-300 ${
                      isActive
                        ? 'w-3.5 h-3.5 scale-110'
                        : 'w-2.5 h-2.5 group-hover:scale-125'
                    }`}
                    style={{
                      background: isPassed ? sector.color : 'rgba(255,249,242,0.22)',
                      boxShadow: isActive
                        ? `0 0 0 4px rgba(255, 210, 76, 0.18), 0 0 16px ${sector.color}`
                        : isPassed
                          ? `0 0 8px ${sector.color}`
                          : 'none',
                    }}
                  />

                  {/* Perfectly centered Monospace Station Label Below Node */}
                  <span
                    className={`absolute top-[33px] left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] tracking-[0.15em] uppercase transition-colors duration-300 ${
                      isActive
                        ? 'text-candy-goldLight font-semibold opacity-100'
                        : 'hidden md:block text-text-muted/65 group-hover:text-white opacity-85'
                    }`}
                  >
                    <span style={{ color: isActive ? sector.color : undefined }} className="mr-1">
                      {sector.number}
                    </span>
                    {sector.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

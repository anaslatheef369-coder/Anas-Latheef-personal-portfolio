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
    color: '#F6CBD4', // Blush
    gradient: 'radial-gradient(circle at 30% 30%, #FFF1F4, #F6CBD4 52%, #EA89A2 100%)',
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
    color: '#FFEAEE', // Blush Light
    gradient: 'radial-gradient(circle at 32% 30%, #FFF1F4 0%, #FFEAEE 48%, #F6CBD4 78%, #6E3B49 100%)',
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
    color: '#F1AABA', // Mid Rose
    gradient: 'radial-gradient(circle at 32% 28%, #FFEAEE, #F1AABA 56%, #6E3B49 100%)',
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
    color: '#EA89A2', // Rose
    gradient: 'radial-gradient(circle at 30% 30%, #F6CBD4, #EA89A2 55%, #4A0F24 100%)',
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
    color: '#D8B2BA', // Dusty Blush
    gradient: 'linear-gradient(155deg, #FFEAEE 0%, #D8B2BA 45%, #EA89A2 75%, #4A0F24 100%)',
  },
  {
    id: 'future-tech',
    number: '06',
    label: 'Future Tech',
    shortLabel: 'URANUS',
    planet: 'Uranus',
    kicker: 'ADVANCED TECH · FUTURE-READY SKILLS',
    au: 19.2,
    align: 'left',
    spacerVh: 270,
    color: '#F1AABA', // Mid Rose
    gradient: 'radial-gradient(circle at 32% 30%, #FFEAEE, #F1AABA 55%, #4A0F24 100%)',
  },
  {
    id: 'contact',
    number: '07',
    label: 'Contact',
    shortLabel: 'NEPTUNE',
    planet: 'Neptune',
    kicker: 'FINAL ORBIT · TRANSMISSION',
    au: 30.07,
    align: 'right',
    spacerVh: 245,
    color: '#F6CBD4', // Blush
    gradient: 'radial-gradient(circle at 30% 28%, #FFF1F4, #F6CBD4 55%, #4A0F24 100%)',
  },
];

export const PlanetNav = ({
  activeIndex,
  progressFillRef,
  onSelectStation,
  hidden = false,
  themeMode = 'night',
}) => {
  const total = PLANET_SECTORS.length;
  const isDay = themeMode === 'day';

  return (
    <nav
      aria-label="Planetary Orbital Progress Rail"
      className={`fixed bottom-0 left-0 right-0 z-40 h-[74px] max-md:h-[calc(74px+env(safe-area-inset-bottom))] max-md:pb-[env(safe-area-inset-bottom)] pointer-events-none select-none flex items-center transition-opacity duration-300 ${
        hidden ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background: isDay
          ? 'linear-gradient(0deg, rgba(214, 238, 253, 0.88) 0%, rgba(214, 238, 253, 0.48) 62%, rgba(214, 238, 253, 0) 100%)'
          : 'linear-gradient(0deg, rgba(19, 0, 4, 0.95) 0%, rgba(19, 0, 4, 0.68) 62%, rgba(19, 0, 4, 0) 100%)',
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
          <div
            className={`relative h-[2px] w-full rounded-full ${
              isDay ? 'bg-[#4A0F24]/20' : 'bg-white/12'
            }`}
          >
            {/* Full-width progress gradient revealed via clip-path */}
            <div
              ref={progressFillRef}
              className="absolute inset-0 rounded-full will-change-[clip-path]"
              style={{
                clipPath: 'inset(0 100% 0 0)',
                background: isDay
                  ? 'linear-gradient(90deg, #8F2D49 0%, #4A0F24 100%)'
                  : 'linear-gradient(90deg, #6E3B49 0%, #EA89A2 45%, #F6CBD4 100%)',
                boxShadow: isDay
                  ? '0 0 10px rgba(74, 15, 36, 0.28)'
                  : '0 0 12px rgba(246, 203, 212, 0.55)',
              }}
            />

            {/* 6 Interactive Planet Node Stops */}
            {PLANET_SECTORS.map((sector, idx) => {
              const pct = (idx / (total - 1)) * 100;
              const isActive = activeIndex === idx;
              const isPassed = idx <= activeIndex;
              const nodeColor = isDay ? (isActive ? '#4A0F24' : '#6E1835') : sector.color;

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
                      background: isPassed
                        ? nodeColor
                        : isDay
                          ? 'rgba(74, 15, 36, 0.28)'
                          : 'rgba(255, 241, 244, 0.22)',
                      boxShadow: isActive
                        ? isDay
                          ? '0 0 0 4px rgba(74, 15, 36, 0.16), 0 0 12px rgba(74, 15, 36, 0.30)'
                          : `0 0 0 4px rgba(246, 203, 212, 0.18), 0 0 16px ${sector.color}`
                        : isPassed
                          ? isDay
                            ? '0 0 6px rgba(110, 24, 53, 0.30)'
                            : `0 0 8px ${sector.color}`
                          : 'none',
                    }}
                  />

                  {/* Perfectly centered Monospace Station Label Below Node */}
                  <span
                    className={`absolute top-[33px] left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] tracking-[0.15em] uppercase transition-colors duration-300 ${
                      isActive
                        ? isDay
                          ? 'text-[#4A0F24] font-semibold opacity-100'
                          : 'text-blush-light font-semibold opacity-100'
                        : isDay
                          ? 'hidden md:block text-[#592333]/90 group-hover:text-[#4A0F24] opacity-90'
                          : 'hidden md:block text-text-muted/65 group-hover:text-white opacity-85'
                    }`}
                  >
                    <span style={{ color: isActive ? nodeColor : undefined }} className="mr-1">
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

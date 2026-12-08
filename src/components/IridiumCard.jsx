import React, { useRef } from 'react';
import { cn } from '../lib/utils';

// Zero-React-re-render spotlight glass card (CSS custom properties only — zero scroll stutter!)
export const IridiumCard = ({
  children,
  className,
  glowColor = 'rgba(255, 210, 76, 0.28)',
  ...props
}) => {
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    el.style.setProperty('--spot-op', '1');
  };

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.setProperty('--spot-op', '0');
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ '--mx': '50%', '--my': '50%', '--spot-op': 0 }}
      className={cn(
        'relative overflow-hidden rounded-xl bg-[#110B1C]/82 backdrop-blur-md border border-candy-gold/22 hover:border-candy-gold/55 transition-colors duration-300 shadow-[0_12px_36px_rgba(0,0,0,0.52)]',
        className
      )}
      {...props}
    >
      {/* Candy Spotlight Hover Glow (pure CSS variables, 0 React re-renders) */}
      <div
        className="pointer-events-none absolute -inset-px rounded-xl transition-opacity duration-300"
        style={{
          opacity: 'var(--spot-op)',
          background: `radial-gradient(360px circle at var(--mx) var(--my), ${glowColor}, transparent 48%)`,
          zIndex: 0,
        }}
      />

      {/* Top Candy Golden Rim */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-candy-gold/55 to-transparent opacity-65 z-10" />

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

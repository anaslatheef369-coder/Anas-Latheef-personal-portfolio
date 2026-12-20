import React, { useRef } from 'react';
import { cn } from '../lib/utils';

// Zero-React-re-render spotlight glass card (CSS custom properties only — zero scroll stutter!)
export const IridiumCard = ({
  children,
  className,
  glowColor = 'rgba(246, 203, 212, 0.28)',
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
        'relative overflow-hidden rounded-xl bg-[var(--bg-card-wine)] backdrop-blur-md border border-[var(--border-accent)] hover:border-[var(--border-accent-hover)] transition-colors duration-300 shadow-[var(--card-shadow)]',
        className
      )}
      {...props}
    >
      {/* Blush Spotlight Hover Glow (pure CSS variables, 0 React re-renders) */}
      <div
        className="pointer-events-none absolute -inset-px rounded-xl transition-opacity duration-300"
        style={{
          opacity: 'var(--spot-op)',
          background: `radial-gradient(360px circle at var(--mx) var(--my), ${glowColor}, transparent 48%)`,
          zIndex: 0,
        }}
      />

      {/* Top Blush Rim */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--border-accent-hover)] to-transparent opacity-65 z-10" />

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

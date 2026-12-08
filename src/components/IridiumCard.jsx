import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

export const IridiumCard = ({
  children,
  className,
  glowColor = 'rgba(255, 107, 26, 0.35)',
  enableTilt = true,
  ...props
}) => {
  const cardRef = useRef(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePosition({ x, y });

    if (enableTilt) {
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -6;
      const rotateY = ((x - centerX) / centerX) * 6;
      setTilt({ rotateX, rotateY });
    }
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={handleMouseLeave}
      animate={{
        rotateX: tilt.rotateX,
        rotateY: tilt.rotateY,
        y: isHovering ? -6 : 0,
      }}
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{ transformPerspective: 1000, transformStyle: 'preserve-3d' }}
      className={cn(
        'relative overflow-hidden rounded-2xl bg-surface backdrop-blur-xl border border-cosmic-orange/20 hover:border-cosmic-orange/50 p-6 sm:p-8 transition-colors duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.55)]',
        className
      )}
      {...props}
    >
      {/* Dynamic Solar Spotlight Hover Glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl transition-opacity duration-300"
        style={{
          opacity: isHovering ? 1 : 0,
          background: `radial-gradient(520px circle at ${mousePosition.x}px ${mousePosition.y}px, ${glowColor}, transparent 45%)`,
          zIndex: 0,
        }}
      />

      {/* Subtle Top Edge Solar Rim Highlight */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cosmic-amber/50 to-transparent opacity-60 pointer-events-none z-10" />

      {/* Smoked Obsidian Inner Sheen */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.04] via-transparent to-cosmic-orange/[0.03] pointer-events-none z-0" />

      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};

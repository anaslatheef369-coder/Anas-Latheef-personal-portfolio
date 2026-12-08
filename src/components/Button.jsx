import React from 'react';
import { cn } from '../lib/utils';

export const Button = ({ children, variant = 'primary', className, ...props }) => {
  const baseStyles =
    'inline-flex items-center justify-center px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-candy-gold';

  const variants = {
    // Signature eightythree-design.de solid gold button that snaps to crisp white on hover!
    primary:
      'bg-candy-gold text-[#07050E] hover:bg-[#FFF9F2] hover:shadow-[0_0_28px_rgba(255,210,76,0.55)]',
    secondary:
      'bg-[#110B1C]/75 text-candy-goldLight border border-candy-gold/35 hover:border-candy-gold hover:bg-candy-gold/15',
  };

  return (
    <button className={cn(baseStyles, variants[variant], className)} {...props}>
      {children}
    </button>
  );
};

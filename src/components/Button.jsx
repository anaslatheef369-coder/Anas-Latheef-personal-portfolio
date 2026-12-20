import React from 'react';
import { cn } from '../lib/utils';

export const Button = ({ children, variant = 'primary', className, ...props }) => {
  const baseStyles =
    'inline-flex items-center justify-center px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-kelly';

  const variants = {
    // Primary action signal: Kelly Green with Deep Wine text (6.86:1 WCAG AA+)
    primary:
      'bg-kelly text-[#4A0F24] hover:bg-kelly-light hover:shadow-[0_0_28px_rgba(45,201,42,0.52)]',
    secondary:
      'bg-[#4A0F24]/80 text-blush-light border border-blush/40 hover:border-blush hover:bg-[#592333]/90',
  };

  return (
    <button className={cn(baseStyles, variants[variant], className)} {...props}>
      {children}
    </button>
  );
};

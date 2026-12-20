import React from 'react';
import { cn } from '../lib/utils';

export const StatusBadge = ({ className, text = "Available for new opportunities" }) => {
  return (
    <div className={cn("inline-flex items-center gap-2 rounded-full border border-kelly/30 bg-kelly/10 px-3 py-1 text-sm font-medium text-kelly backdrop-blur-md", className)}>
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-kelly opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-kelly"></span>
      </span>
      {text}
    </div>
  );
};

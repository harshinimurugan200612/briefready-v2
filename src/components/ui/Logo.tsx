import React from 'react';
import { cn } from '../../lib/utils';

interface LogoProps {
  collapsed?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ collapsed = false, className }) => {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6258D9] text-white">
        {/* Minimal "fork into clarity" geometric mark */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 8H6.5M6.5 8L10 4.5H13M6.5 8L10 11.5H13"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="4.5" r="1.2" fill="currentColor" />
        </svg>
      </span>
      {!collapsed && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#20242C]">
          BriefReady
        </span>
      )}
    </div>
  );
};

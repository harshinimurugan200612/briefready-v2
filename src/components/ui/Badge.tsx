import React from 'react';
import { cn } from '../../lib/utils';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'reference' | 'critical';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-[#F3F4F6] text-[#555D6B]',
  accent: 'bg-[#F2F1FC] text-[#5046C7]',
  success: 'bg-[#EFF8F3] text-[#1F7A54]',
  warning: 'bg-[#FDF6E9] text-[#9A6316]',
  reference: 'bg-[#EFF5FD] text-[#2C5EA8]',
  critical: 'bg-[#FDF2F3] text-[#B23A48]',
};

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', dot = false, className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-5 whitespace-nowrap',
        TONE_MAP[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            tone === 'success' && 'bg-[#1F7A54]',
            tone === 'warning' && 'bg-[#C4821D]',
            tone === 'reference' && 'bg-[#3D72BE]',
            tone === 'critical' && 'bg-[#B23A48]',
            tone === 'accent' && 'bg-[#6258D9]',
            tone === 'neutral' && 'bg-[#8A92A0]'
          )}
        />
      )}
      {children}
    </span>
  );
};

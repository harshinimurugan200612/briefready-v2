import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
}

/**
 * Right-side drawer on desktop/tablet, bottom sheet on mobile.
 */
export const SlideOver: React.FC<SlideOverProps> = ({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'md:max-w-[540px]',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#20242C]/20 md:items-stretch md:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          'flex max-h-[88vh] w-full flex-col rounded-t-2xl border-t border-[#ECEEF2] bg-white shadow-[0_-8px_30px_rgba(32,36,44,0.1)] md:max-h-none md:h-full md:rounded-none md:border-l md:border-t-0 md:shadow-[-8px_0_30px_rgba(32,36,44,0.06)]',
          widthClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#E1E4EA] md:hidden" />
        <div className="flex items-start justify-between gap-4 border-b border-[#ECEEF2] px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-[16px] font-semibold text-[#20242C]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-[13px] text-[#777F8D]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="shrink-0 rounded-md p-1.5 text-[#777F8D] hover:bg-[#F3F4F6] hover:text-[#20242C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

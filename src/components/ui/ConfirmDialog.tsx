import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';

export const ConfirmDialog: React.FC = () => {
  const { confirmState, closeConfirm } = useApp();

  useEffect(() => {
    if (!confirmState?.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConfirm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmState?.open, closeConfirm]);

  if (!confirmState?.open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#20242C]/25 p-4"
      onClick={closeConfirm}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div
        className="animate-fade-in w-full max-w-md rounded-xl border border-[#ECEEF2] bg-white p-6 shadow-[0_12px_36px_rgba(32,36,44,0.12)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-title" className="text-[16px] font-semibold text-[#20242C]">
            {confirmState.title}
          </h3>
          <button
            type="button"
            onClick={closeConfirm}
            aria-label="Close dialog"
            className="rounded-md p-1 text-[#98A0AE] hover:bg-[#F3F4F6] hover:text-[#20242C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-[#777F8D]">
          {confirmState.description}
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={closeConfirm}
            className="rounded-lg border border-[#ECEEF2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              confirmState.onConfirm();
              closeConfirm();
            }}
            className={cn(
              'rounded-lg px-3.5 py-2 text-[13px] font-medium text-white transition-colors',
              confirmState.destructive
                ? 'bg-[#B23A48] hover:bg-[#992F3B]'
                : 'bg-[#6258D9] hover:bg-[#5349C7]'
            )}
          >
            {confirmState.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};

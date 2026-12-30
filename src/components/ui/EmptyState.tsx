import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDE1E7] bg-white px-6 py-14 text-center">
      <h3 className="text-[15px] font-semibold text-[#20242C]">{title}</h3>
      <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-[#777F8D]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

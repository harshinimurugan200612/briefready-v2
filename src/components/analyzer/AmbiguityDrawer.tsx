import React from 'react';
import { ChevronLeft, ChevronRight, MessageSquarePlus } from 'lucide-react';
import { AmbiguityItem } from '../../types/briefready';
import { SlideOver } from '../ui/SlideOver';
import { Badge } from '../ui/Badge';
import { ForkExplorer } from './ForkExplorer';

interface AmbiguityDrawerProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  hourlyRate?: number;
  ambiguities: AmbiguityItem[];
  activeAmbiguity: AmbiguityItem | null;
  onSelectAmbiguity: (item: AmbiguityItem) => void;
  onSendToClarification: (ambiguityId: string) => void;
}

export const AmbiguityDrawer: React.FC<AmbiguityDrawerProps> = ({
  open,
  onClose,
  projectId,
  hourlyRate,
  ambiguities,
  activeAmbiguity,
  onSelectAmbiguity,
  onSendToClarification,
}) => {
  if (!activeAmbiguity) return null;

  const idx = ambiguities.findIndex((a) => a.id === activeAmbiguity.id);
  const hasPrev = idx > 0;
  const hasNext = idx >= 0 && idx < ambiguities.length - 1;

  const badgeTone =
    activeAmbiguity.status === 'resolved'
      ? 'success'
      : activeAmbiguity.kind === 'critical'
        ? 'critical'
        : activeAmbiguity.kind === 'reference'
          ? 'reference'
          : 'warning';

  const statusLabel =
    activeAmbiguity.status === 'resolved'
      ? 'Resolved'
      : activeAmbiguity.status === 'client_proposed'
        ? 'Client proposed'
        : activeAmbiguity.status === 'awaiting_client'
          ? 'Awaiting client'
          : 'Needs clarification';

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={`"${activeAmbiguity.phrase}"`}
      subtitle={`${activeAmbiguity.category} · Exact quote at characters ${activeAmbiguity.start}–${activeAmbiguity.end}`}
      widthClass="md:max-w-[560px]"
    >
      <div className="space-y-6">
        {/* Navigation bar between detected phrases */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone={badgeTone} dot>
              {statusLabel}
            </Badge>
            <span className="text-[12px] text-[#98A0AE]">
              {idx + 1} of {ambiguities.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && onSelectAmbiguity(ambiguities[idx - 1])}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#ECEEF2] text-[#5C6472] hover:bg-[#F3F4F6] disabled:opacity-40"
              aria-label="Previous phrase"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && onSelectAmbiguity(ambiguities[idx + 1])}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#ECEEF2] text-[#5C6472] hover:bg-[#F3F4F6] disabled:opacity-40"
              aria-label="Next phrase"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Why it needs clarification */}
        <div className="space-y-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#98A0AE]">
            Why this needs clarification
          </h3>
          <p className="text-[14px] leading-relaxed text-[#20242C]">
            {activeAmbiguity.explanation}
          </p>
          <p className="text-[13px] font-medium text-[#5C6472]">
            Estimated impact: <span className="text-[#20242C]">{activeAmbiguity.impactSummary}</span>
          </p>
        </div>

        {/* Suggested client question */}
        <div className="rounded-xl border border-[#ECEEF2] bg-[#F8F9FB] p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#98A0AE]">
            Suggested client question
          </p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#20242C]">
            "{activeAmbiguity.suggestedQuestion}"
          </p>
          {activeAmbiguity.status !== 'resolved' && (
            <button
              type="button"
              onClick={() => onSendToClarification(activeAmbiguity.id)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#5349C7]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Ask client about this
            </button>
          )}
        </div>

        {/* Signature Fork Explorer */}
        <div className="space-y-3 pt-1">
          <div>
            <h3 className="text-[15px] font-semibold text-[#20242C]">Fork in the Brief</h3>
            <p className="mt-0.5 text-[13px] text-[#777F8D]">
              Compare possible interpretations of "{activeAmbiguity.phrase}" before development begins.
            </p>
          </div>
          <ForkExplorer
            key={activeAmbiguity.id}
            projectId={projectId}
            ambiguity={activeAmbiguity}
            hourlyRate={hourlyRate}
            compact
          />
        </div>
      </div>
    </SlideOver>
  );
};

import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { Project, ReadinessWeights } from '../../types/briefready';
import { useApp } from '../../context/AppContext';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';

interface ReadinessSummaryProps {
  project: Project;
}

export const ReadinessSummary: React.FC<ReadinessSummaryProps> = ({ project }) => {
  const { getReadiness, settings, updateReadinessWeights } = useApp();
  const readiness = getReadiness(project);
  const [expanded, setExpanded] = useState(false);
  const [showWeights, setShowWeights] = useState(false);

  const tone =
    readiness.statusLabel === 'Ready to Start'
      ? 'success'
      : readiness.statusLabel === 'In Review'
        ? 'reference'
        : readiness.statusLabel === 'Awaiting Client'
          ? 'warning'
          : 'critical';

  const handleWeightChange = (key: keyof ReadinessWeights, value: number) => {
    updateReadinessWeights({
      ...settings.readinessWeights,
      [key]: Math.max(0, Math.min(50, value)),
    });
  };

  return (
    <section className="rounded-xl border border-[#ECEEF2] bg-white px-5 py-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-baseline gap-1">
            <span className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[#20242C]">
              {readiness.score}%
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-semibold text-[#20242C]">Project readiness</span>
              <Badge tone={tone} dot>
                {readiness.statusLabel}
              </Badge>
            </div>
            <p className="mt-0.5 text-[12px] text-[#777F8D]">
              Internal planning indicator — not a prediction of project success.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWeights((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] px-2.5 py-1.5 text-[12px] font-medium text-[#5C6472] hover:bg-[#F8F9FB] hover:text-[#20242C]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Weights
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#ECEEF2] px-2.5 py-1.5 text-[12px] font-medium text-[#5C6472] hover:bg-[#F8F9FB] hover:text-[#20242C]"
          >
            {expanded ? 'Hide details' : 'How it’s scored'}
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Horizontal progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300',
            readiness.canStart ? 'bg-[#1F7A54]' : 'bg-[#6258D9]'
          )}
          style={{ width: `${Math.max(2, readiness.score)}%` }}
        />
      </div>

      {/* Recommended next action & blockers */}
      <div className="flex flex-col gap-2.5 text-[13px] sm:flex-row sm:items-start sm:justify-between">
        <p className="text-[#39404D]">
          <span className="font-semibold text-[#20242C]">Next action: </span>
          {readiness.recommendedNextAction}
        </p>
        {readiness.blockers.length > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium text-[#B23A48]">
            <AlertTriangle className="h-3.5 w-3.5" />
            {readiness.blockers.length} blocker{readiness.blockers.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {/* Weight config */}
      {showWeights && (
        <div className="rounded-lg border border-[#ECEEF2] bg-[#FAFBFD] p-4 space-y-3">
          <p className="text-[12.5px] font-semibold text-[#20242C]">
            Configurable scoring weights
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {readiness.breakdown.map((item) => (
              <label key={item.key} className="space-y-1 text-[12px]">
                <div className="flex justify-between text-[#5C6472]">
                  <span>{item.label}</span>
                  <span className="font-medium tabular-nums text-[#20242C]">
                    {settings.readinessWeights[item.key]}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={5}
                  value={settings.readinessWeights[item.key]}
                  onChange={(e) => handleWeightChange(item.key, Number(e.target.value))}
                  className="w-full accent-[#6258D9]"
                />
              </label>
            ))}
          </div>
          <p className="text-[11.5px] text-[#777F8D]">
            Generating AI interpretations never raises readiness — only approved evidence and
            resolved items affect the score.
          </p>
        </div>
      )}

      {/* Breakdown details */}
      {expanded && (
        <div className="space-y-4 border-t border-[#ECEEF2] pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {readiness.breakdown.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-medium text-[#20242C]">
                    {item.label}{' '}
                    <span className="text-[#98A0AE] font-normal">(w: {item.weight})</span>
                  </span>
                  <span className="tabular-nums font-semibold text-[#20242C]">{item.score}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                  <div
                    className="h-full rounded-full bg-[#6258D9]/80 transition-all duration-300"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                <p className="text-[12px] text-[#777F8D]">{item.detail}</p>
              </div>
            ))}
          </div>

          {readiness.blockers.length > 0 && (
            <div className="rounded-lg bg-[#FDF2F3] px-3.5 py-3 space-y-1">
              <p className="text-[12px] font-semibold text-[#8E2A36]">
                Blockers preventing "Ready to Start"
              </p>
              <ul className="space-y-0.5 text-[12.5px] text-[#8E2A36]/90">
                {readiness.blockers.map((b, idx) => (
                  <li key={idx}>• {b}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

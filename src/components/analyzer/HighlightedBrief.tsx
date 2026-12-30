import React, { useMemo } from 'react';
import { AmbiguityItem } from '../../types/briefready';
import { verifyHighlightBounds } from '../../lib/analysisEngine';
import { cn } from '../../lib/utils';

interface HighlightedBriefProps {
  text: string;
  ambiguities: AmbiguityItem[];
  activeAmbiguityId: string | null;
  onSelect: (ambiguity: AmbiguityItem) => void;
}

type Segment =
  | { type: 'text'; content: string; key: string }
  | { type: 'mark'; content: string; ambiguity: AmbiguityItem; key: string };

export const HighlightedBrief: React.FC<HighlightedBriefProps> = ({
  text,
  ambiguities,
  activeAmbiguityId,
  onSelect,
}) => {
  const segments = useMemo<Segment[]>(() => {
    const valid = ambiguities
      .filter((a) => verifyHighlightBounds(text, a))
      .sort((a, b) => a.start - b.start);

    const out: Segment[] = [];
    let cursor = 0;

    for (const amb of valid) {
      if (amb.start < cursor) continue; // Defensive non-overlap guard
      if (amb.start > cursor) {
        out.push({
          type: 'text',
          content: text.slice(cursor, amb.start),
          key: `t-${cursor}`,
        });
      }
      out.push({
        type: 'mark',
        content: text.slice(amb.start, amb.end),
        ambiguity: amb,
        key: `m-${amb.id}`,
      });
      cursor = amb.end;
    }

    if (cursor < text.length) {
      out.push({
        type: 'text',
        content: text.slice(cursor),
        key: `t-${cursor}`,
      });
    }

    return out;
  }, [text, ambiguities]);

  return (
    <div>
      <p className="whitespace-pre-wrap text-[17px] leading-[1.85] tracking-[-0.005em] text-[#20242C]">
        {segments.map((seg) => {
          if (seg.type === 'text') {
            return <React.Fragment key={seg.key}>{seg.content}</React.Fragment>;
          }
          const kind = seg.ambiguity.status === 'resolved' ? 'resolved' : seg.ambiguity.kind;
          const isActive = seg.ambiguity.id === activeAmbiguityId;
          return (
            <button
              key={seg.key}
              type="button"
              data-active={isActive}
              onClick={() => onSelect(seg.ambiguity)}
              className={cn(
                'br-mark inline text-left font-medium',
                kind === 'ambiguity' && 'br-mark-ambiguity',
                kind === 'reference' && 'br-mark-reference',
                kind === 'critical' && 'br-mark-critical',
                kind === 'resolved' && 'br-mark-resolved'
              )}
              title={`${seg.ambiguity.category} — Click to explore interpretations`}
            >
              {seg.content}
            </button>
          );
        })}
      </p>

      {/* Subtle inline legend */}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#ECEEF2] pt-4 text-[12px] text-[#777F8D]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#FAE8C5] border border-[#E2B15B]" />
          Ambiguity
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#DCE9FA] border border-[#7EA6DE]" />
          Reference phrase
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F8DADB] border border-[#D9828B]" />
          Critical uncertainty
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#D6EDE1] border border-[#6AB593]" />
          Resolved with evidence
        </span>
      </div>
    </div>
  );
};

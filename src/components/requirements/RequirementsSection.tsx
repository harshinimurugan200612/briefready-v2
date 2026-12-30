import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { EvidenceType, Project, RequirementItem } from '../../types/briefready';
import { useApp } from '../../context/AppContext';
import { Badge, BadgeTone } from '../ui/Badge';
import { getEvidenceTypeLabel } from '../../lib/evidence';

interface RequirementsSectionProps {
  project: Project;
}

const STATUS_TONE: Record<RequirementItem['status'], BadgeTone> = {
  Open: 'neutral',
  'Awaiting response': 'warning',
  'Client proposed': 'reference',
  Confirmed: 'success',
  Rejected: 'critical',
};

const CATEGORIES: RequirementItem['category'][] = [
  'Scope',
  'Deliverables',
  'Timeline',
  'Budget',
  'Technical',
  'Responsibilities',
  'Acceptance',
];

export const RequirementsSection: React.FC<RequirementsSectionProps> = ({ project }) => {
  const {
    addRequirement,
    updateRequirementStatus,
    attachEvidenceToRequirement,
    deleteRequirement,
    pushToast,
  } = useApp();

  const [blockedMsg, setBlockedMsg] = useState<{ reqId: string; reason: string } | null>(null);
  const [addingOpen, setAddingOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<RequirementItem['category']>('Scope');
  const [newCritical, setNewCritical] = useState(false);

  const [evidenceForId, setEvidenceForId] = useState<string | null>(null);
  const [evType, setEvType] = useState<EvidenceType>('original_quote');
  const [evQuote, setEvQuote] = useState('');
  const [evSource, setEvSource] = useState('');

  const handleStatusChange = (reqId: string, nextStatus: RequirementItem['status']) => {
    const res = updateRequirementStatus(project.id, reqId, nextStatus);
    if (!res.ok) {
      setBlockedMsg({
        reqId,
        reason: res.reason ?? 'Supporting evidence is required before confirming.',
      });
      pushToast('Cannot confirm without supporting evidence', 'warning');
    } else {
      setBlockedMsg(null);
    }
  };

  const handleAddReq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addRequirement(project.id, {
      name: newName.trim(),
      description: newDesc.trim() || 'Added requirement awaiting evidence confirmation.',
      category: newCategory,
      isCritical: newCritical,
    });
    setNewName('');
    setNewDesc('');
    setNewCritical(false);
    setAddingOpen(false);
  };

  const handleAttachEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceForId || !evQuote.trim()) return;
    attachEvidenceToRequirement(project.id, evidenceForId, {
      type: evType,
      quote: evQuote.trim(),
      sourceLabel:
        evSource.trim() ||
        (evType === 'original_quote'
          ? 'Original client brief (verbatim)'
          : evType === 'client_clarification'
            ? 'Client clarification note'
            : 'Approved decision record'),
      verifiedBy: 'Manual verification',
    });
    setEvQuote('');
    setEvSource('');
    setEvidenceForId(null);
    setBlockedMsg(null);
  };

  const confirmedCount = project.requirements.filter((r) => r.status === 'Confirmed').length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold text-[#20242C]">Requirements & evidence</h2>
          <p className="mt-0.5 text-[13px] text-[#777F8D]">
            {confirmedCount} of {project.requirements.length} confirmed. Confirmation requires
            documented client evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddingOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add requirement
        </button>
      </div>

      {addingOpen && (
        <form
          onSubmit={handleAddReq}
          className="rounded-xl border border-[#ECEEF2] bg-white p-4 space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Requirement name"
              className="sm:col-span-2 rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as RequirementItem['category'])}
              className="rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Brief description of what needs to be confirmed..."
            className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-[13px] text-[#555D6B]">
              <input
                type="checkbox"
                checked={newCritical}
                onChange={(e) => setNewCritical(e.target.checked)}
                className="rounded border-[#DDE1E7] accent-[#6258D9]"
              />
              Mark as critical blocker until confirmed
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddingOpen(false)}
                className="rounded-lg border border-[#ECEEF2] px-3 py-1.5 text-[13px] font-medium text-[#20242C]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#6258D9] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#5349C7]"
              >
                Add
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#ECEEF2] bg-white divide-y divide-[#ECEEF2]">
        {project.requirements.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13.5px] text-[#777F8D]">
            No requirements tracked yet. Add one above or approve a client clarification response.
          </p>
        ) : (
          project.requirements.map((req) => {
            const isBlocked = blockedMsg?.reqId === req.id;
            const isAttaching = evidenceForId === req.id;
            return (
              <div key={req.id} className="px-5 py-4 space-y-2.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#20242C]">{req.name}</span>
                      <Badge tone={STATUS_TONE[req.status]} dot>
                        {req.status}
                      </Badge>
                      <span className="text-[12px] text-[#98A0AE]">{req.category}</span>
                      {req.isCritical && req.status !== 'Confirmed' && (
                        <span className="text-[11.5px] font-medium text-[#B23A48]">Critical</span>
                      )}
                    </div>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[#5C6472]">
                      {req.description}
                    </p>
                    {req.proposedText && req.status === 'Client proposed' && (
                      <p className="mt-1.5 text-[12.5px] text-[#2C5EA8]">
                        Proposed: {req.proposedText}
                      </p>
                    )}

                    {/* Supporting evidence records */}
                    {req.evidence.length > 0 ? (
                      <div className="mt-2.5 space-y-1.5">
                        {req.evidence.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-start gap-2 rounded-lg bg-[#EFF8F3] px-3 py-2 text-[12.5px] text-[#1A5C3F]"
                          >
                            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F7A54]" />
                            <div>
                              <span className="font-semibold">
                                {getEvidenceTypeLabel(ev.type)}:
                              </span>{' '}
                              "{ev.quote}"
                              <span className="block text-[11.5px] text-[#2F7558]/80">
                                {ev.sourceLabel}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-[#98A0AE]">
                        <FileText className="h-3.5 w-3.5" />
                        No verified evidence attached yet.
                      </p>
                    )}
                  </div>

                  {/* Controls */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <select
                      value={req.status}
                      onChange={(e) =>
                        handleStatusChange(req.id, e.target.value as RequirementItem['status'])
                      }
                      aria-label={`Status for ${req.name}`}
                      className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#20242C] focus:border-[#6258D9] focus:outline-none"
                    >
                      <option value="Open">Open</option>
                      <option value="Awaiting response">Awaiting response</option>
                      <option value="Client proposed">Client proposed</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setEvidenceForId(isAttaching ? null : req.id)}
                      className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#5C6472] hover:bg-[#F8F9FB] hover:text-[#20242C]"
                    >
                      Attach evidence
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRequirement(project.id, req.id)}
                      aria-label={`Remove ${req.name}`}
                      className="rounded-lg p-1.5 text-[#98A0AE] hover:bg-[#FDF2F3] hover:text-[#B23A48]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Guardrail block banner */}
                {isBlocked && blockedMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#F1CDD1] bg-[#FDF2F3] px-3.5 py-2.5 text-[12.5px] text-[#8E2A36]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B23A48]" />
                    <div className="flex-1">
                      <p className="font-semibold">Confirmation blocked — evidence required</p>
                      <p className="mt-0.5 leading-snug">{blockedMsg.reason}</p>
                    </div>
                  </div>
                )}

                {/* Inline attach evidence form */}
                {isAttaching && (
                  <form
                    onSubmit={handleAttachEvidence}
                    className="rounded-lg border border-[#ECEEF2] bg-[#FAFBFD] p-3.5 space-y-2.5"
                  >
                    <p className="text-[12.5px] font-semibold text-[#20242C]">
                      Attach documented evidence
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <select
                        value={evType}
                        onChange={(e) => setEvType(e.target.value as EvidenceType)}
                        className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#6258D9] focus:outline-none"
                      >
                        <option value="original_quote">Exact original client quotation</option>
                        <option value="client_clarification">Recorded client clarification</option>
                        <option value="approved_decision">Approved decision record</option>
                      </select>
                      <input
                        type="text"
                        value={evSource}
                        onChange={(e) => setEvSource(e.target.value)}
                        placeholder="Source (e.g., Email Apr 12 / Call note)"
                        className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#6258D9] focus:outline-none"
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={evQuote}
                      onChange={(e) => setEvQuote(e.target.value)}
                      placeholder="Paste the exact client quotation or confirmed clarification wording..."
                      className="w-full rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#6258D9] focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEvidenceForId(null)}
                        className="rounded-md border border-[#ECEEF2] bg-white px-2.5 py-1 text-[12px] font-medium text-[#20242C]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-md bg-[#1F7A54] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#196646]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Save evidence
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

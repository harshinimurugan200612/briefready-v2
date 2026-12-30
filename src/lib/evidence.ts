import { EvidenceRecord, RequirementItem } from '../types/briefready';

export interface EvidenceCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Checks whether a single evidence record qualifies as valid documented evidence.
 * AI-generated interpretations and freelancer selections are never valid evidence.
 */
export function isValidEvidence(record: EvidenceRecord): boolean {
  if (!record.quote || record.quote.trim().length < 3) return false;
  if (!record.sourceLabel || record.sourceLabel.trim().length === 0) return false;
  return (
    record.type === 'original_quote' ||
    record.type === 'client_clarification' ||
    record.type === 'approved_decision'
  );
}

/**
 * Strict guardrail: prevents confirming a requirement without valid supporting evidence.
 */
export function canConfirmRequirement(req: RequirementItem): EvidenceCheckResult {
  const validRecords = req.evidence.filter(isValidEvidence);
  if (validRecords.length === 0) {
    return {
      allowed: false,
      reason:
        'A requirement cannot be confirmed without valid supporting evidence. Attach an exact client quotation, a recorded client clarification, or approve a client response first. AI-generated interpretations and freelancer selections do not count as evidence.',
    };
  }
  return { allowed: true };
}

export function getEvidenceTypeLabel(type: EvidenceRecord['type']): string {
  switch (type) {
    case 'original_quote':
      return 'Original brief quote';
    case 'client_clarification':
      return 'Client clarification';
    case 'approved_decision':
      return 'Approved decision';
  }
}

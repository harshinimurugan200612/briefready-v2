import {
  Project,
  ProjectStatus,
  ReadinessResult,
  ReadinessWeights,
} from '../types/briefready';

export const DEFAULT_READINESS_WEIGHTS: ReadinessWeights = {
  scopeClarity: 25,
  deliverables: 15,
  deadline: 15,
  budget: 10,
  technical: 15,
  responsibilities: 10,
  acceptance: 10,
};

export function normalizeWeights(weights: ReadinessWeights): ReadinessWeights {
  const total =
    weights.scopeClarity +
    weights.deliverables +
    weights.deadline +
    weights.budget +
    weights.technical +
    weights.responsibilities +
    weights.acceptance;
  if (total <= 0) return DEFAULT_READINESS_WEIGHTS;
  return weights;
}

/**
 * Transparent, evidence-driven readiness calculator.
 * Generating AI interpretations NEVER increases this score.
 * Only resolved ambiguities, confirmed evidence-backed requirements, and explicit project details do.
 */
export function calculateReadiness(
  project: Project,
  weights: ReadinessWeights = DEFAULT_READINESS_WEIGHTS
): ReadinessResult {
  const w = normalizeWeights(weights);
  const totalWeight =
    w.scopeClarity +
    w.deliverables +
    w.deadline +
    w.budget +
    w.technical +
    w.responsibilities +
    w.acceptance;

  const missingMap = new Map(project.missingInfo.map((m) => [m.key, m]));
  const confirmedByCategory = (cat: string) =>
    project.requirements.filter(
      (r) => r.category === cat && r.status === 'Confirmed' && r.evidence.length > 0
    );

  // 1. Scope clarity — strictly based on resolved vs total ambiguities
  const totalAmbiguities = project.ambiguities.length;
  const resolvedAmbiguities = project.ambiguities.filter((a) => a.status === 'resolved').length;
  const scopeScore =
    project.originalBrief.trim().length === 0
      ? 0
      : totalAmbiguities === 0
        ? 45
        : Math.round((resolvedAmbiguities / totalAmbiguities) * 100);
  const scopeDetail =
    totalAmbiguities === 0
      ? 'Brief not analyzed yet — run analysis to surface ambiguities.'
      : `${resolvedAmbiguities} of ${totalAmbiguities} flagged phrase${totalAmbiguities === 1 ? '' : 's'} resolved with evidence.`;

  // 2. Deliverables
  const delivConfirmed = confirmedByCategory('Deliverables').length;
  const delivMissing = missingMap.get('deliverables');
  const pagesMissing = missingMap.get('pages');
  let deliverablesScore = 0;
  if (delivConfirmed > 0) {
    deliverablesScore = delivMissing && !delivMissing.resolved ? 70 : 100;
  } else if (delivMissing?.resolved || pagesMissing?.resolved) {
    deliverablesScore = 60;
  } else if (project.requirements.some((r) => r.category === 'Deliverables')) {
    deliverablesScore = 25;
  }
  const deliverablesDetail =
    delivConfirmed > 0
      ? `${delivConfirmed} confirmed deliverable requirement${delivConfirmed === 1 ? '' : 's'}.`
      : 'Deliverables and page/screen counts still need confirmation.';

  // 3. Deadline
  const hasDeadlineField = Boolean(project.deadline && project.deadline.trim().length > 0);
  const timelineConfirmed = confirmedByCategory('Timeline').length > 0;
  const deadlineMissing = missingMap.get('deadline');
  let deadlineScore = 0;
  if (timelineConfirmed) deadlineScore = 100;
  else if (hasDeadlineField) deadlineScore = 75;
  else if (deadlineMissing?.resolved) deadlineScore = 60;
  const deadlineDetail = timelineConfirmed
    ? 'Timeline confirmed with client evidence.'
    : hasDeadlineField
      ? `Target date set (${project.deadline}), pending final confirmation.`
      : 'No concrete target deadline recorded yet.';

  // 4. Budget
  const hasBudgetField = Boolean(project.budget && project.budget.trim().length > 0);
  const budgetConfirmed = confirmedByCategory('Budget').length > 0;
  const budgetMissing = missingMap.get('budget');
  let budgetScore = 0;
  if (budgetConfirmed) budgetScore = 100;
  else if (hasBudgetField) budgetScore = 75;
  else if (budgetMissing?.resolved) budgetScore = 60;
  const budgetDetail = budgetConfirmed
    ? 'Budget confirmed with supporting evidence.'
    : hasBudgetField
      ? `Budget range noted (${project.budget}).`
      : 'No confirmed budget or commercial range provided.';

  // 5. Technical requirements
  const techConfirmed = confirmedByCategory('Technical').length;
  const techMissing = missingMap.get('technical');
  let techScore = 0;
  if (techConfirmed >= 2) techScore = 100;
  else if (techConfirmed === 1) techScore = 65;
  else if (techMissing?.resolved) techScore = 60;
  else if (project.requirements.some((r) => r.category === 'Technical')) techScore = 20;
  const techDetail =
    techConfirmed > 0
      ? `${techConfirmed} technical requirement${techConfirmed === 1 ? '' : 's'} confirmed.`
      : 'Hosting, integrations, performance targets, and stack unspecified.';

  // 6. Responsibilities
  const respConfirmed = confirmedByCategory('Responsibilities').length;
  const contentMissing = missingMap.get('content');
  const rolesMissing = missingMap.get('roles');
  let respScore = 0;
  if (respConfirmed > 0) respScore = 100;
  else if (contentMissing?.resolved && rolesMissing?.resolved) respScore = 90;
  else if (contentMissing?.resolved || rolesMissing?.resolved) respScore = 50;
  const respDetail =
    respConfirmed > 0
      ? 'Client and delivery responsibilities confirmed.'
      : 'Content ownership and user role definitions are incomplete.';

  // 7. Acceptance criteria
  const accConfirmed = confirmedByCategory('Acceptance').length;
  const accMissing = missingMap.get('acceptance');
  let accScore = 0;
  if (accConfirmed > 0) accScore = 100;
  else if (accMissing?.resolved) accScore = 70;
  const accDetail =
    accConfirmed > 0
      ? `${accConfirmed} acceptance standard${accConfirmed === 1 ? '' : 's'} confirmed.`
      : 'Definition of done and sign-off criteria have not been confirmed.';

  const breakdown: ReadinessResult['breakdown'] = [
    { key: 'scopeClarity', label: 'Scope clarity', weight: w.scopeClarity, score: scopeScore, detail: scopeDetail },
    { key: 'deliverables', label: 'Deliverables', weight: w.deliverables, score: deliverablesScore, detail: deliverablesDetail },
    { key: 'deadline', label: 'Deadline', weight: w.deadline, score: deadlineScore, detail: deadlineDetail },
    { key: 'budget', label: 'Budget', weight: w.budget, score: budgetScore, detail: budgetDetail },
    { key: 'technical', label: 'Technical specs', weight: w.technical, score: techScore, detail: techDetail },
    { key: 'responsibilities', label: 'Responsibilities', weight: w.responsibilities, score: respScore, detail: respDetail },
    { key: 'acceptance', label: 'Acceptance criteria', weight: w.acceptance, score: accScore, detail: accDetail },
  ];

  const weightedSum = breakdown.reduce((sum, item) => sum + item.score * item.weight, 0);
  const rawScore = Math.round(weightedSum / totalWeight);

  // Critical blocker enforcement
  const blockers: string[] = [];
  const unresolvedCriticalAmbiguities = project.ambiguities.filter(
    (a) => a.isCritical && a.status !== 'resolved'
  );
  for (const a of unresolvedCriticalAmbiguities) {
    blockers.push(`Critical phrase unresolved: "${a.phrase}"`);
  }
  const unresolvedCriticalReqs = project.requirements.filter(
    (r) => r.isCritical && r.status !== 'Confirmed'
  );
  for (const r of unresolvedCriticalReqs) {
    blockers.push(`Critical requirement not confirmed: ${r.name}`);
  }
  const criticalMissing = project.missingInfo.filter((m) => m.isCritical && !m.resolved);
  for (const m of criticalMissing.slice(0, 3)) {
    blockers.push(`Missing critical info: ${m.label}`);
  }

  const hasCriticalBlocker =
    unresolvedCriticalAmbiguities.length > 0 || unresolvedCriticalReqs.length > 0;
  const canStart = !hasCriticalBlocker && rawScore >= 75;

  const hasPendingReview = project.sessions.some((s) =>
    s.answers.some((a) => a.reviewStatus === 'pending')
  );
  const hasSentSession = project.sessions.some((s) => s.status === 'sent');

  let statusLabel: ProjectStatus;
  if (!project.lastAnalyzedAt) {
    statusLabel = 'Draft';
  } else if (canStart) {
    statusLabel = 'Ready to Start';
  } else if (hasPendingReview) {
    statusLabel = 'In Review';
  } else if (hasSentSession) {
    statusLabel = 'Awaiting Client';
  } else {
    statusLabel = 'Needs Clarity';
  }

  // Recommended next action
  let recommendedNextAction = 'Generate and export the final specification brief.';
  if (!project.lastAnalyzedAt) {
    recommendedNextAction = 'Analyze the client brief to uncover ambiguous phrases and missing details.';
  } else if (hasPendingReview) {
    recommendedNextAction = 'Review submitted client clarification responses and approve valid evidence.';
  } else if (unresolvedCriticalAmbiguities.length > 0) {
    recommendedNextAction = `Explore interpretations for "${unresolvedCriticalAmbiguities[0].phrase}" and send it for client clarification.`;
  } else if (project.ambiguities.some((a) => a.status === 'open')) {
    recommendedNextAction = 'Create a clarification session for remaining open ambiguities.';
  } else if (unresolvedCriticalReqs.length > 0) {
    recommendedNextAction = `Confirm evidence for "${unresolvedCriticalReqs[0].name}" before kicking off.`;
  } else if (hasSentSession) {
    recommendedNextAction = 'Follow up on the sent clarification session or simulate a client response.';
  } else if (rawScore < 75) {
    recommendedNextAction = 'Resolve missing project information (deadline, budget, or acceptance criteria).';
  }

  return {
    score: rawScore,
    statusLabel,
    canStart,
    breakdown,
    blockers,
    recommendedNextAction,
  };
}

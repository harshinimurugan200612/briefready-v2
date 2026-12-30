import { jsPDF } from 'jspdf';
import { Project, ReadinessResult } from '../types/briefready';
import { formatDateTime, formatShortDate } from './utils';
import { getEvidenceTypeLabel } from './evidence';

export function exportFinalBriefPDF(project: Project, readiness: ReadinessResult): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 52;
  const maxWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 54;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 52;
    }
  };

  const addText = (
    text: string,
    opts: {
      size?: number;
      color?: [number, number, number];
      bold?: boolean;
      lineHeight?: number;
      indent?: number;
      spaceAfter?: number;
    } = {}
  ) => {
    const size = opts.size ?? 10;
    const lineHeight = opts.lineHeight ?? size * 1.45;
    const indent = opts.indent ?? 0;
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const [r, g, b] = opts.color ?? [32, 36, 44];
    doc.setTextColor(r, g, b);
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    ensureSpace(lines.length * lineHeight);
    lines.forEach((line) => {
      doc.text(line, marginX + indent, y);
      y += lineHeight;
    });
    y += opts.spaceAfter ?? 4;
  };

  const addSectionHeading = (num: string, title: string, tag?: string) => {
    ensureSpace(34);
    y += 10;
    doc.setDrawColor(236, 238, 242);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(98, 88, 217);
    doc.text(`${num}.`, marginX, y);

    doc.setTextColor(32, 36, 44);
    doc.text(title, marginX + 20, y);

    if (tag) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(119, 127, 141);
      doc.text(tag, pageWidth - marginX, y, { align: 'right' });
    }
    y += 16;
  };

  // Header band
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(98, 88, 217);
  doc.text('BRIEFREADY  ·  FINAL SPECIFICATION BRIEF', marginX, y);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(32, 36, 44);
  const titleLines = doc.splitTextToSize(project.name, maxWidth) as string[];
  titleLines.forEach((line) => {
    doc.text(line, marginX, y);
    y += 26;
  });

  addText(`Client: ${project.clientName}   |   Type: ${project.projectType}   |   Status: ${readiness.statusLabel}`, {
    size: 10,
    color: [119, 127, 141],
    spaceAfter: 2,
  });
  addText(
    `Readiness indicator (internal planning): ${readiness.score}%   |   Generated: ${formatDateTime(new Date().toISOString())}`,
    {
      size: 9,
      color: [119, 127, 141],
      spaceAfter: 6,
    }
  );
  if (project.isDemo) {
    addText('DEMONSTRATION DATA — Illustrative prototype project for BriefReady.', {
      size: 8.5,
      bold: true,
      color: [154, 99, 22],
      spaceAfter: 8,
    });
  }

  const confirmedReqs = project.requirements.filter(
    (r) => r.status === 'Confirmed' && r.evidence.length > 0
  );
  const proposedReqs = project.requirements.filter((r) => r.status === 'Client proposed');
  const pendingClientAnswers = project.sessions.flatMap((s) =>
    s.answers
      .filter((a) => a.reviewStatus === 'pending')
      .map((a) => {
        const q = s.questions.find((qq) => qq.id === a.questionId);
        return {
          phrase: q?.phrase ?? 'Clarification item',
          summary: a.selectedOptionTitle || a.customAnswer || 'Response submitted',
          comment: a.comment,
          sessionTitle: s.title,
        };
      })
  );
  const openReqs = project.requirements.filter(
    (r) => r.status === 'Open' || r.status === 'Awaiting response'
  );
  const openAmbiguities = project.ambiguities.filter((a) => a.status !== 'resolved');

  // 1. Project overview
  addSectionHeading('1', 'Project Overview', 'Source record');
  addText('Original client request (verbatim):', {
    size: 8.5,
    bold: true,
    color: [119, 127, 141],
    spaceAfter: 2,
  });
  addText(`"${project.originalBrief}"`, {
    size: 9.5,
    color: [45, 51, 61],
    indent: 10,
    spaceAfter: 6,
  });

  // 2. Project objectives
  addSectionHeading('2', 'Project Objectives', 'Planning');
  if (project.objectives.length > 0) {
    project.objectives.forEach((o) =>
      addText(`•  ${o}`, { size: 9.5, indent: 6, spaceAfter: 3 })
    );
  } else {
    addText('No explicit project objectives documented yet.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  }

  // 3. Confirmed requirements
  addSectionHeading('3', 'Confirmed Requirements', 'Evidence-backed only');
  if (confirmedReqs.length === 0) {
    addText('No requirements are currently confirmed with supporting evidence.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  } else {
    confirmedReqs.forEach((req) => {
      addText(`✓  ${req.name} [${req.category}]`, {
        size: 10,
        bold: true,
        color: [31, 122, 84],
        spaceAfter: 2,
      });
      addText(req.description, { size: 9.5, indent: 14, spaceAfter: 2 });
      const ev = req.evidence[req.evidence.length - 1];
      if (ev) {
        addText(`Evidence (${getEvidenceTypeLabel(ev.type)}): "${ev.quote}" — ${ev.sourceLabel}`, {
          size: 8.5,
          color: [119, 127, 141],
          indent: 14,
          spaceAfter: 6,
        });
      }
    });
  }

  // 4. Deliverables
  addSectionHeading('4', 'Deliverables', 'Confirmed vs. pending');
  const delivReqs = project.requirements.filter((r) => r.category === 'Deliverables');
  if (delivReqs.length === 0) {
    addText('Concrete launch deliverables are still unresolved and must be confirmed.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  } else {
    delivReqs.forEach((d) =>
      addText(`•  ${d.name} (${d.status}): ${d.description}`, {
        size: 9.5,
        indent: 6,
        spaceAfter: 3,
      })
    );
  }

  // 5. Technical specifications
  addSectionHeading('5', 'Technical Specifications');
  const techReqs = project.requirements.filter((r) => r.category === 'Technical');
  if (techReqs.length === 0) {
    addText('Hosting, tech stack, and third-party integration details remain open.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  } else {
    techReqs.forEach((t) =>
      addText(`•  ${t.name} (${t.status}): ${t.description}`, {
        size: 9.5,
        indent: 6,
        spaceAfter: 3,
      })
    );
  }

  // 6. Timeline
  addSectionHeading('6', 'Timeline');
  addText(
    project.deadline
      ? `Target deadline noted: ${formatShortDate(project.deadline)}`
      : 'No confirmed launch date specified yet.',
    { size: 9.5, spaceAfter: 3 }
  );
  project.requirements
    .filter((r) => r.category === 'Timeline')
    .forEach((r) =>
      addText(`•  ${r.name} (${r.status}): ${r.description}`, { size: 9.5, indent: 6, spaceAfter: 2 })
    );

  // 7. Budget
  addSectionHeading('7', 'Budget');
  if (project.budget?.trim()) {
    addText(`Provided budget range: ${project.budget}`, { size: 9.5, spaceAfter: 2 });
  } else {
    addText('No budget range was supplied by the client.', {
      size: 9.5,
      color: [119, 127, 141],
      spaceAfter: 2,
    });
  }
  if (project.hourlyRate) {
    addText(`Illustrative planning hourly rate: $${project.hourlyRate}/hr (internal estimate only).`, {
      size: 8.5,
      color: [119, 127, 141],
    });
  }

  // 8. Responsibilities
  addSectionHeading('8', 'Responsibilities');
  const respReqs = project.requirements.filter((r) => r.category === 'Responsibilities');
  if (respReqs.length === 0) {
    addText('Content supply, product photography, and stakeholder sign-off ownership need confirmation.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  } else {
    respReqs.forEach((r) =>
      addText(`•  ${r.name} (${r.status}): ${r.description}`, { size: 9.5, indent: 6, spaceAfter: 3 })
    );
  }

  // 9. Acceptance criteria
  addSectionHeading('9', 'Acceptance Criteria');
  const accReqs = project.requirements.filter((r) => r.category === 'Acceptance');
  if (accReqs.length === 0) {
    addText('Definition of done and formal sign-off criteria remain unresolved.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  } else {
    accReqs.forEach((r) =>
      addText(`•  ${r.name} (${r.status}): ${r.description}`, { size: 9.5, indent: 6, spaceAfter: 3 })
    );
  }

  // 10. Exclusions & Planning Assumptions
  addSectionHeading('10', 'Exclusions & Planning Assumptions', 'Not client-confirmed');
  if (project.exclusions.length > 0) {
    addText('Out of scope / Exclusions:', { size: 9, bold: true, color: [119, 127, 141], spaceAfter: 2 });
    project.exclusions.forEach((ex) =>
      addText(`–  ${ex}`, { size: 9.5, indent: 8, spaceAfter: 2 })
    );
  }
  if (project.planningAssumptions.length > 0) {
    y += 4;
    addText('Planning assumptions (require validation before execution):', {
      size: 9,
      bold: true,
      color: [154, 99, 22],
      spaceAfter: 2,
    });
    project.planningAssumptions.forEach((as) =>
      addText(`•  ${as}`, { size: 9.5, indent: 8, spaceAfter: 2 })
    );
  }

  // 11. Client-proposed & Outstanding questions
  addSectionHeading('11', 'Outstanding Questions & Unresolved Items', 'Awaiting confirmation');
  if (proposedReqs.length > 0 || pendingClientAnswers.length > 0) {
    addText('Client-proposed (submitted, awaiting formal approval):', {
      size: 9,
      bold: true,
      color: [44, 94, 168],
      spaceAfter: 2,
    });
    proposedReqs.forEach((r) =>
      addText(`•  ${r.name}: ${r.proposedText ?? r.description}`, { size: 9.5, indent: 8, spaceAfter: 3 })
    );
    pendingClientAnswers.forEach((ans) =>
      addText(
        `•  "${ans.phrase}": ${ans.summary}${ans.comment ? ` — "${ans.comment}"` : ''} (${ans.sessionTitle})`,
        { size: 9.5, indent: 8, spaceAfter: 3 }
      )
    );
  }
  if (openReqs.length > 0) {
    y += 2;
    addText('Unresolved requirements:', { size: 9, bold: true, color: [178, 58, 72], spaceAfter: 2 });
    openReqs.forEach((r) =>
      addText(`•  ${r.name} (${r.status}): ${r.description}`, { size: 9.5, indent: 8, spaceAfter: 3 })
    );
  }
  if (openAmbiguities.length > 0) {
    y += 2;
    addText('Open phrase clarifications:', { size: 9, bold: true, color: [154, 99, 22], spaceAfter: 2 });
    openAmbiguities.forEach((a) =>
      addText(`•  "${a.phrase}" — ${a.suggestedQuestion}`, { size: 9.2, indent: 8, spaceAfter: 3 })
    );
  }
  if (
    proposedReqs.length === 0 &&
    pendingClientAnswers.length === 0 &&
    openReqs.length === 0 &&
    openAmbiguities.length === 0
  ) {
    addText('No outstanding questions remain.', { size: 9.5, color: [31, 122, 84] });
  }

  // 12. Evidence References
  addSectionHeading('12', 'Evidence References');
  const allEvidence = confirmedReqs.flatMap((r) =>
    r.evidence.map((e) => ({ reqName: r.name, ...e }))
  );
  if (allEvidence.length === 0) {
    addText('No verified evidence entries recorded yet.', {
      size: 9.5,
      color: [119, 127, 141],
    });
  } else {
    allEvidence.forEach((e, idx) => {
      addText(
        `[${idx + 1}]  ${e.reqName}  ·  ${getEvidenceTypeLabel(e.type)}  ·  ${e.sourceLabel}`,
        { size: 9, bold: true, spaceAfter: 1 }
      );
      addText(`"${e.quote}"  (${formatDateTime(e.recordedAt)})`, {
        size: 8.5,
        color: [119, 127, 141],
        indent: 14,
        spaceAfter: 5,
      });
    });
  }

  // Footer pagination on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(236, 238, 242);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(152, 160, 174);
    doc.text('BriefReady — Understand the brief before you build.', marginX, pageHeight - 22);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`${safeName || 'briefready'}-final-brief.pdf`);
}

export function exportProjectJSON(project: Project, readiness: ReadinessResult): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    generator: 'BriefReady 2.0 (Local-first Prototype)',
    readinessIndicator: readiness,
    project,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  a.href = url;
  a.download = `${safeName || 'briefready'}-specification.json`;
  a.click();
  URL.revokeObjectURL(url);
}

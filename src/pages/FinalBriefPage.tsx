import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileJson, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportFinalBriefPDF, exportProjectJSON } from '../lib/pdfExport';
import { getEvidenceTypeLabel } from '../lib/evidence';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDateTime, formatShortDate } from '../lib/utils';

export const FinalBriefPage: React.FC = () => {
  const { projects, activeProject, setActiveProjectId, getReadiness, pushToast } = useApp();
  const navigate = useNavigate();

  if (!activeProject) {
    return (
      <EmptyState
        title="No project selected"
        description="Open a project workspace to preview and export the final specification brief."
        action={
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white"
          >
            Go to My Projects
          </button>
        }
      />
    );
  }

  const readiness = getReadiness(activeProject);
  const confirmedReqs = activeProject.requirements.filter(
    (r) => r.status === 'Confirmed' && r.evidence.length > 0
  );
  const proposedReqs = activeProject.requirements.filter((r) => r.status === 'Client proposed');
  const pendingClientAnswers = activeProject.sessions.flatMap((s) =>
    s.answers
      .filter((a) => a.reviewStatus === 'pending')
      .map((a) => {
        const q = s.questions.find((qq) => qq.id === a.questionId);
        return {
          id: `${s.id}:${a.questionId}`,
          phrase: q?.phrase ?? 'Clarification item',
          summary: a.selectedOptionTitle || a.customAnswer || 'Response submitted',
          comment: a.comment,
          sessionTitle: s.title,
        };
      })
  );
  const unresolvedReqs = activeProject.requirements.filter(
    (r) => r.status === 'Open' || r.status === 'Awaiting response'
  );
  const openAmbiguities = activeProject.ambiguities.filter((a) => a.status !== 'resolved');
  const allEvidence = confirmedReqs.flatMap((r) =>
    r.evidence.map((e) => ({ reqName: r.name, ...e }))
  );

  const handleDownloadPDF = () => {
    exportFinalBriefPDF(activeProject, readiness);
    pushToast('Downloaded Final Brief PDF');
  };

  const handleExportJSON = () => {
    exportProjectJSON(activeProject, readiness);
    pushToast('Exported specification JSON');
  };

  return (
    <div className="space-y-7">
      {/* Page Actions Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#20242C]">
            Final Brief
          </h1>
          <p className="mt-1 text-[15px] text-[#777F8D]">
            Confirmed items, client proposals, unresolved questions, and planning assumptions — kept strictly separate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeProject.id}
            onChange={(e) => setActiveProjectId(e.target.value)}
            aria-label="Switch project"
            className="rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] font-medium text-[#20242C] focus:border-[#6258D9] focus:outline-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
          >
            <FileJson className="h-4 w-4 text-[#5C6472]" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#5349C7]"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Document Preview Surface */}
      <article className="mx-auto max-w-[820px] rounded-xl border border-[#ECEEF2] bg-white px-6 py-8 sm:px-12 sm:py-12 space-y-9">
        {/* Document Header */}
        <header className="border-b border-[#ECEEF2] pb-6 space-y-3">
          <p className="text-[11.5px] font-semibold uppercase tracking-widest text-[#6258D9]">
            BriefReady · Specification Document
          </p>
          <h2 className="text-[28px] font-semibold tracking-[-0.025em] text-[#20242C]">
            {activeProject.name}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] text-[#777F8D]">
            <span>Client: {activeProject.clientName}</span>
            <span>·</span>
            <span>{activeProject.projectType}</span>
            <span>·</span>
            <Badge tone={readiness.canStart ? 'success' : 'warning'} dot>
              {readiness.statusLabel} ({readiness.score}%)
            </Badge>
            {activeProject.isDemo && <Badge tone="neutral">Demonstration Data</Badge>}
          </div>
          <p className="text-[12px] text-[#98A0AE]">
            Readiness is an internal planning indicator, not a prediction of project success.
          </p>
        </header>

        {/* 1. Project Overview */}
        <DocSection num="1" title="Project overview">
          <p className="text-[12px] font-medium uppercase tracking-wider text-[#98A0AE] mb-1.5">
            Original client request (verbatim)
          </p>
          <blockquote className="border-l-2 border-[#6258D9]/40 pl-4 text-[14.5px] leading-relaxed text-[#39404D]">
            "{activeProject.originalBrief}"
          </blockquote>
        </DocSection>

        {/* 2. Project Objectives */}
        <DocSection num="2" title="Project objectives">
          {activeProject.objectives.length > 0 ? (
            <ul className="space-y-1.5 text-[14px] text-[#39404D] list-disc pl-5">
              {activeProject.objectives.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-[#98A0AE]">No explicit objectives documented yet.</p>
          )}
        </DocSection>

        {/* 3. Confirmed Requirements */}
        <DocSection num="3" title="Confirmed requirements" badge={<Badge tone="success">Confirmed · Evidence-backed</Badge>}>
          {confirmedReqs.length === 0 ? (
            <p className="text-[14px] text-[#98A0AE]">
              No requirements are currently confirmed with documented evidence.
            </p>
          ) : (
            <div className="space-y-4">
              {confirmedReqs.map((r) => (
                <div key={r.id} className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-semibold text-[#20242C]">{r.name}</span>
                    <span className="text-[12px] text-[#98A0AE]">{r.category}</span>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-[#5C6472]">{r.description}</p>
                  {r.evidence[r.evidence.length - 1] && (
                    <p className="inline-flex items-start gap-1.5 text-[12.5px] text-[#1F7A54]">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {getEvidenceTypeLabel(r.evidence[r.evidence.length - 1].type)}: "
                        {r.evidence[r.evidence.length - 1].quote}"
                      </span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </DocSection>

        {/* 4. Deliverables */}
        <DocSection num="4" title="Deliverables">
          <CategoryReqList
            reqs={activeProject.requirements.filter((r) => r.category === 'Deliverables')}
            empty="Concrete launch deliverables remain open for confirmation."
          />
        </DocSection>

        {/* 5. Technical Specifications */}
        <DocSection num="5" title="Technical specifications">
          <CategoryReqList
            reqs={activeProject.requirements.filter((r) => r.category === 'Technical')}
            empty="Hosting, tech stack, and third-party integration specs are not yet confirmed."
          />
        </DocSection>

        {/* 6. Timeline */}
        <DocSection num="6" title="Timeline">
          <p className="text-[14px] text-[#39404D] mb-2">
            {activeProject.deadline
              ? `Target deadline recorded: ${formatShortDate(activeProject.deadline)}`
              : 'No concrete launch deadline has been confirmed yet.'}
          </p>
          <CategoryReqList
            reqs={activeProject.requirements.filter((r) => r.category === 'Timeline')}
            empty=""
          />
        </DocSection>

        {/* 7. Budget */}
        <DocSection num="7" title="Budget">
          <p className="text-[14px] text-[#39404D]">
            {activeProject.budget?.trim()
              ? `Provided budget range: ${activeProject.budget}`
              : 'No client budget range provided.'}
          </p>
          {activeProject.hourlyRate && (
            <p className="mt-1 text-[12.5px] text-[#98A0AE]">
              Internal planning rate used for illustrative Fork diffs: ${activeProject.hourlyRate}/hr
              (not a formal quote).
            </p>
          )}
        </DocSection>

        {/* 8. Responsibilities */}
        <DocSection num="8" title="Responsibilities">
          <CategoryReqList
            reqs={activeProject.requirements.filter((r) => r.category === 'Responsibilities')}
            empty="Content ownership and role responsibilities are still open."
          />
        </DocSection>

        {/* 9. Acceptance Criteria */}
        <DocSection num="9" title="Acceptance criteria">
          <CategoryReqList
            reqs={activeProject.requirements.filter((r) => r.category === 'Acceptance')}
            empty="Formal definition of done and sign-off authority remain unresolved."
          />
        </DocSection>

        {/* 10. Exclusions & Planning Assumptions */}
        <DocSection
          num="10"
          title="Exclusions & planning assumptions"
          badge={<Badge tone="warning">Not client-confirmed</Badge>}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#98A0AE] mb-1.5">
                Exclusions
              </p>
              {activeProject.exclusions.length > 0 ? (
                <ul className="space-y-1 text-[13.5px] text-[#5C6472]">
                  {activeProject.exclusions.map((ex, i) => (
                    <li key={i}>– {ex}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13.5px] text-[#98A0AE]">None recorded yet.</p>
              )}
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9A6316] mb-1.5">
                Planning assumptions
              </p>
              {activeProject.planningAssumptions.length > 0 ? (
                <ul className="space-y-1 text-[13.5px] text-[#5C6472]">
                  {activeProject.planningAssumptions.map((as, i) => (
                    <li key={i}>• {as}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13.5px] text-[#98A0AE]">None recorded yet.</p>
              )}
            </div>
          </div>
        </DocSection>

        {/* 11. Client-proposed & Outstanding Questions */}
        <DocSection
          num="11"
          title="Outstanding questions"
          badge={<Badge tone="critical">Unresolved — do not treat as agreed</Badge>}
        >
          <div className="space-y-5">
            {(proposedReqs.length > 0 || pendingClientAnswers.length > 0) && (
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2C5EA8] mb-2">
                  Client-proposed (submitted, awaiting formal approval)
                </p>
                <ul className="space-y-1.5 text-[13.5px] text-[#39404D]">
                  {proposedReqs.map((r) => (
                    <li key={r.id}>
                      <strong>{r.name}:</strong> {r.proposedText ?? r.description}
                    </li>
                  ))}
                  {pendingClientAnswers.map((ans) => (
                    <li key={ans.id}>
                      <strong>"{ans.phrase}":</strong> {ans.summary}
                      {ans.comment ? ` — "${ans.comment}"` : ''}
                      <span className="ml-1.5 text-[12px] text-[#777F8D]">({ans.sessionTitle})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {unresolvedReqs.length > 0 && (
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#B23A48] mb-2">
                  Unresolved requirements
                </p>
                <ul className="space-y-1.5 text-[13.5px] text-[#39404D]">
                  {unresolvedReqs.map((r) => (
                    <li key={r.id}>
                      <strong>{r.name}</strong> ({r.status}) — {r.description}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {openAmbiguities.length > 0 && (
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9A6316] mb-2">
                  Open phrase clarifications
                </p>
                <ul className="space-y-1.5 text-[13.5px] text-[#39404D]">
                  {openAmbiguities.map((a) => (
                    <li key={a.id}>
                      <strong>"{a.phrase}"</strong> — {a.suggestedQuestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {proposedReqs.length === 0 &&
              pendingClientAnswers.length === 0 &&
              unresolvedReqs.length === 0 &&
              openAmbiguities.length === 0 && (
                <p className="text-[14px] text-[#1F7A54]">No outstanding questions remain.</p>
              )}
          </div>
        </DocSection>

        {/* 12. Evidence References */}
        <DocSection num="12" title="Evidence references">
          {allEvidence.length === 0 ? (
            <p className="text-[14px] text-[#98A0AE]">No verified evidence references yet.</p>
          ) : (
            <ol className="space-y-2.5 text-[13px] text-[#39404D]">
              {allEvidence.map((e, i) => (
                <li key={e.id} className="leading-relaxed">
                  <span className="font-semibold text-[#20242C]">[{i + 1}] {e.reqName}</span>{' '}
                  <span className="text-[#777F8D]">· {getEvidenceTypeLabel(e.type)}</span>
                  <div className="text-[#5C6472]">
                    "{e.quote}" — {e.sourceLabel} ({formatDateTime(e.recordedAt)})
                  </div>
                </li>
              ))}
            </ol>
          )}
        </DocSection>
      </article>
    </div>
  );
};

const DocSection: React.FC<{
  num: string;
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}> = ({ num, title, badge, children }) => (
  <section className="space-y-3 border-t border-[#F0F2F5] pt-6 first:border-t-0 first:pt-0">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-[16px] font-semibold text-[#20242C]">
        <span className="mr-2 text-[#6258D9]">{num}.</span>
        {title}
      </h3>
      {badge}
    </div>
    <div>{children}</div>
  </section>
);

const CategoryReqList: React.FC<{
  reqs: Array<{ id: string; name: string; description: string; status: string }>;
  empty: string;
}> = ({ reqs, empty }) => {
  if (reqs.length === 0) {
    return empty ? <p className="text-[14px] text-[#98A0AE]">{empty}</p> : null;
  }
  return (
    <ul className="space-y-2 text-[14px] text-[#39404D]">
      {reqs.map((r) => (
        <li key={r.id}>
          <span className="font-semibold text-[#20242C]">{r.name}</span>{' '}
          <span className="text-[12.5px] text-[#777F8D]">({r.status})</span> — {r.description}
        </li>
      ))}
    </ul>
  );
};

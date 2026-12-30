import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Edit3,
  MessageSquarePlus,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AmbiguityItem } from '../types/briefready';
import { SAMPLE_BRIEF_TEXT } from '../lib/analysisEngine';
import { HighlightedBrief } from '../components/analyzer/HighlightedBrief';
import { AmbiguityDrawer } from '../components/analyzer/AmbiguityDrawer';
import { ForkExplorer } from '../components/analyzer/ForkExplorer';
import { RequirementsSection } from '../components/requirements/RequirementsSection';
import { ReadinessSummary } from '../components/readiness/ReadinessSummary';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { cn } from '../lib/utils';

export const AnalyzerPage: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    runBriefAnalysis,
    toggleMissingInfoResolved,
    pushToast,
    createClarificationSession,
  } = useApp();
  const navigate = useNavigate();

  const [draftText, setDraftText] = useState(activeProject?.originalBrief ?? '');
  const [mode, setMode] = useState<'highlighted' | 'edit'>(
    activeProject?.lastAnalyzedAt && activeProject.ambiguities.length > 0 ? 'highlighted' : 'edit'
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedAmbiguityId, setSelectedAmbiguityId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Sync when active project switches
  useEffect(() => {
    setDraftText(activeProject?.originalBrief ?? '');
    setMode(
      activeProject?.lastAnalyzedAt && activeProject.ambiguities.length > 0 ? 'highlighted' : 'edit'
    );
    setSelectedAmbiguityId(activeProject?.ambiguities[0]?.id ?? null);
    setDrawerOpen(false);
  }, [activeProject?.id]);

  const activeAmbiguity = useMemo<AmbiguityItem | null>(() => {
    if (!activeProject || !selectedAmbiguityId) return null;
    return activeProject.ambiguities.find((a) => a.id === selectedAmbiguityId) ?? null;
  }, [activeProject, selectedAmbiguityId]);

  if (!activeProject) {
    return (
      <EmptyState
        title="Select or create a project first"
        description="Brief Analyzer runs directly inside a project workspace so highlights, forks, and evidence stay linked."
        action={
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#5349C7]"
          >
            Go to My Projects
          </button>
        }
      />
    );
  }

  const handleAnalyze = () => {
    if (!draftText.trim()) {
      pushToast('Paste a client request before analyzing.', 'warning');
      return;
    }
    setAnalyzing(true);
    setTimeout(() => {
      const detected = runBriefAnalysis(activeProject.id, draftText);
      setAnalyzing(false);
      setMode('highlighted');
      setSelectedAmbiguityId(detected[0]?.id ?? null);
      pushToast(
        detected.length > 0
          ? `Found ${detected.length} phrases needing clarification`
          : 'Analysis complete — no common ambiguous phrases detected',
        detected.length > 0 ? 'success' : 'info'
      );
    }, 260);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setDraftText(text);
        setMode('edit');
        pushToast('Pasted from clipboard', 'info');
      }
    } catch {
      pushToast('Clipboard access blocked — press Ctrl/Cmd+V in the editor.', 'info');
    }
  };

  const handleSelectPhrase = (item: AmbiguityItem) => {
    setSelectedAmbiguityId(item.id);
    setDrawerOpen(true);
  };

  const handleSendSingleToClarification = (ambiguityId: string) => {
    const amb = activeProject.ambiguities.find((a) => a.id === ambiguityId);
    if (!amb) return;
    createClarificationSession(
      activeProject.id,
      `Clarify "${amb.phrase}"`,
      `Before we lock estimates, please confirm which direction matches your goal for "${amb.phrase}".`,
      [ambiguityId]
    );
    setDrawerOpen(false);
    navigate('/clarification');
  };

  const openAmbiguities = activeProject.ambiguities.filter((a) => a.status !== 'resolved');
  const unresolvedMissing = activeProject.missingInfo.filter((m) => !m.resolved);

  return (
    <div className="space-y-9">
      {/* Page Title & Project Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#20242C]">
            Let’s understand your brief.
          </h1>
          <p className="mt-1 text-[15px] text-[#777F8D]">
            Paste your client’s request. We’ll help you identify what needs clarification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={activeProject.id}
            onChange={(e) => setActiveProjectId(e.target.value)}
            aria-label="Switch active project"
            className="rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] font-medium text-[#20242C] focus:border-[#6258D9] focus:outline-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Document Editor / Highlighted Surface */}
      <section className="rounded-xl border border-[#ECEEF2] bg-white">
        {/* Subtle Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEEF2] px-5 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#F4F5F8] p-0.5">
            <button
              type="button"
              onClick={() => setMode('highlighted')}
              disabled={!activeProject.lastAnalyzedAt}
              className={cn(
                'rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors disabled:opacity-40',
                mode === 'highlighted'
                  ? 'bg-white text-[#20242C] shadow-[0_1px_2px_rgba(32,36,44,0.06)]'
                  : 'text-[#777F8D] hover:text-[#20242C]'
              )}
            >
              Highlighted brief
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={cn(
                'rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors',
                mode === 'edit'
                  ? 'bg-white text-[#20242C] shadow-[0_1px_2px_rgba(32,36,44,0.06)]'
                  : 'text-[#777F8D] hover:text-[#20242C]'
              )}
            >
              Edit text
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'edit' ? (
              <>
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#5C6472] hover:bg-[#F8F9FB] hover:text-[#20242C]"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  Paste request
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText(SAMPLE_BRIEF_TEXT);
                    pushToast('Loaded sample e-commerce brief', 'info');
                  }}
                  className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#5C6472] hover:bg-[#F8F9FB] hover:text-[#20242C]"
                >
                  Sample brief
                </button>
                <button
                  type="button"
                  onClick={() => setDraftText('')}
                  className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#777F8D] hover:bg-[#F3F4F6] hover:text-[#20242C]"
                >
                  Clear
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setMode('edit')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#5C6472] hover:bg-[#F8F9FB] hover:text-[#20242C]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit request
              </button>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#5349C7] disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {analyzing ? 'Analysing...' : 'Analyse Brief'}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-7 sm:px-8 sm:py-8">
          {mode === 'edit' ? (
            <textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={7}
              placeholder="Paste your client’s project request verbatim here..."
              className="w-full resize-y border-0 bg-transparent text-[16.5px] leading-[1.75] text-[#20242C] placeholder:text-[#A4ACB9] focus:outline-none"
            />
          ) : (
            <div className="space-y-3">
              <p className="text-[12px] font-medium uppercase tracking-wider text-[#98A0AE]">
                Original client request — click any highlighted phrase to explore interpretations
              </p>
              <HighlightedBrief
                text={activeProject.originalBrief}
                ambiguities={activeProject.ambiguities}
                activeAmbiguityId={selectedAmbiguityId}
                onSelect={handleSelectPhrase}
              />
            </div>
          )}
        </div>
      </section>

      {/* Compact Analysis Results Summary Strip */}
      {activeProject.lastAnalyzedAt && (
        <section className="flex flex-wrap items-center justify-between gap-4 border-y border-[#ECEEF2] py-4 text-[13.5px]">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2.5">
            <span>
              <strong className="tabular-nums text-[#20242C]">
                {activeProject.ambiguities.length}
              </strong>{' '}
              <span className="text-[#777F8D]">ambiguities detected</span>
            </span>
            <span>
              <strong className="tabular-nums text-[#20242C]">{unresolvedMissing.length}</strong>{' '}
              <span className="text-[#777F8D]">missing details</span>
            </span>
            <span>
              <strong className="tabular-nums text-[#20242C]">
                {activeProject.contradictions.length}
              </strong>{' '}
              <span className="text-[#777F8D]">
                potential {activeProject.contradictions.length === 1 ? 'contradiction' : 'contradictions'}
              </span>
            </span>
            <span>
              <strong className="tabular-nums text-[#6258D9]">{openAmbiguities.length}</strong>{' '}
              <span className="text-[#777F8D]">clarifications recommended</span>
            </span>
          </div>

          {openAmbiguities.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/clarification')}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6258D9] hover:text-[#5349C7]"
            >
              Send for clarification
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </section>
      )}

      {/* Signature Interactive Fork Explorer Area */}
      {activeProject.ambiguities.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold text-[#20242C]">Fork in the Brief</h2>
              <p className="mt-0.5 text-[13.5px] text-[#777F8D]">
                One vague phrase can create three different projects. Select a phrase below to
                compare interpretations.
              </p>
            </div>
            {activeAmbiguity && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="text-[13px] font-medium text-[#6258D9] hover:text-[#5349C7]"
              >
                Open side panel
              </button>
            )}
          </div>

          {/* Horizontal phrase selector pills */}
          <div className="flex flex-wrap gap-2">
            {activeProject.ambiguities.map((amb) => {
              const isActive = amb.id === selectedAmbiguityId;
              const isResolved = amb.status === 'resolved';
              return (
                <button
                  key={amb.id}
                  type="button"
                  onClick={() => setSelectedAmbiguityId(amb.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'border-[#6258D9] bg-[#F2F1FC] text-[#4E44C6]'
                      : isResolved
                        ? 'border-[#CDE8DA] bg-[#EFF8F3] text-[#1F7A54]'
                        : 'border-[#ECEEF2] bg-white text-[#39404D] hover:border-[#DDE1E7] hover:bg-[#FAFBFD]'
                  )}
                >
                  <span>"{amb.phrase}"</span>
                  {amb.isCritical && !isResolved && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B23A48]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Inline Fork Explorer for active phrase */}
          {activeAmbiguity && (
            <div className="rounded-xl border border-[#ECEEF2] bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16px] font-semibold text-[#20242C]">
                      "{activeAmbiguity.phrase}"
                    </span>
                    <Badge
                      tone={
                        activeAmbiguity.status === 'resolved'
                          ? 'success'
                          : activeAmbiguity.kind === 'critical'
                            ? 'critical'
                            : activeAmbiguity.kind === 'reference'
                              ? 'reference'
                              : 'warning'
                      }
                      dot
                    >
                      {activeAmbiguity.status === 'resolved'
                        ? 'Resolved'
                        : activeAmbiguity.status === 'client_proposed'
                          ? 'Client proposed'
                          : activeAmbiguity.status === 'awaiting_client'
                            ? 'Awaiting client'
                            : activeAmbiguity.category}
                    </Badge>
                  </div>
                  <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-[#5C6472]">
                    {activeAmbiguity.explanation}
                  </p>
                </div>

                {activeAmbiguity.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => handleSendSingleToClarification(activeAmbiguity.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[12.5px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5 text-[#6258D9]" />
                    Ask client
                  </button>
                )}
              </div>

              <ForkExplorer
                key={activeAmbiguity.id}
                projectId={activeProject.id}
                ambiguity={activeAmbiguity}
                hourlyRate={activeProject.hourlyRate}
              />
            </div>
          )}
        </section>
      )}

      {/* Potential Contradictions & Missing Info */}
      {activeProject.lastAnalyzedAt &&
        (activeProject.contradictions.length > 0 || activeProject.missingInfo.length > 0) && (
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Contradictions */}
            <section className="space-y-3">
              <h2 className="text-[16px] font-semibold text-[#20242C]">Potential contradictions</h2>
              {activeProject.contradictions.length === 0 ? (
                <p className="text-[13.5px] text-[#777F8D]">
                  No conflicting requirements detected in this brief.
                </p>
              ) : (
                <div className="divide-y divide-[#ECEEF2] rounded-xl border border-[#ECEEF2] bg-white">
                  {activeProject.contradictions.map((c) => (
                    <div key={c.id} className="p-4 space-y-1.5">
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className={cn(
                            'mt-0.5 h-4 w-4 shrink-0',
                            c.severity === 'critical' ? 'text-[#B23A48]' : 'text-[#C4821D]'
                          )}
                        />
                        <p className="text-[14px] font-semibold text-[#20242C]">{c.title}</p>
                      </div>
                      <p className="pl-6 text-[13px] leading-relaxed text-[#5C6472]">
                        {c.explanation}
                      </p>
                      {c.phrases.length > 0 && (
                        <p className="pl-6 text-[12px] text-[#98A0AE]">
                          Referenced phrases: {c.phrases.map((p) => `"${p}"`).join(' vs. ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Missing Info */}
            <section className="space-y-3">
              <h2 className="text-[16px] font-semibold text-[#20242C]">Missing information</h2>
              <div className="divide-y divide-[#ECEEF2] rounded-xl border border-[#ECEEF2] bg-white">
                {activeProject.missingInfo.map((m) => (
                  <div key={m.id} className="flex items-start gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => toggleMissingInfoResolved(activeProject.id, m.id)}
                      aria-label={`Mark ${m.label} as ${m.resolved ? 'unresolved' : 'addressed'}`}
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                        m.resolved
                          ? 'border-[#1F7A54] bg-[#1F7A54] text-white'
                          : 'border-[#D1D6E0] bg-white hover:border-[#6258D9]'
                      )}
                    >
                      {m.resolved && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'text-[13.5px] font-medium',
                            m.resolved ? 'line-through text-[#98A0AE]' : 'text-[#20242C]'
                          )}
                        >
                          {m.label}
                        </span>
                        {m.isCritical && !m.resolved && (
                          <span className="text-[11px] font-medium text-[#B23A48]">Critical</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#777F8D]">
                        {m.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

      {/* Compact Readiness Indicator */}
      <ReadinessSummary project={activeProject} />

      {/* Integrated Requirements & Evidence Guardrails */}
      <RequirementsSection project={activeProject} />

      {/* Contextual Side Drawer / Mobile Bottom Sheet */}
      <AmbiguityDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        projectId={activeProject.id}
        hourlyRate={activeProject.hourlyRate}
        ambiguities={activeProject.ambiguities}
        activeAmbiguity={activeAmbiguity}
        onSelectAmbiguity={(item) => setSelectedAmbiguityId(item.id)}
        onSendToClarification={handleSendSingleToClarification}
      />
    </div>
  );
};

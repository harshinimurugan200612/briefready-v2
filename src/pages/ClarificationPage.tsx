import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  History,
  Info,
  Plus,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, BadgeTone } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { cn, formatDateTime, formatRelativeTime } from '../lib/utils';

const REVIEW_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Client proposed — review needed', tone: 'reference' },
  accepted: { label: 'Approved & confirmed', tone: 'success' },
  needs_clarification: { label: 'More clarification requested', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'critical' },
};

export const ClarificationPage: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    createClarificationSession,
    reviewClientAnswer,
    pushToast,
  } = useApp();
  const navigate = useNavigate();

  const unresolvedAmbiguities = useMemo(
    () => (activeProject?.ambiguities ?? []).filter((a) => a.status !== 'resolved'),
    [activeProject]
  );

  const [creatingOpen, setCreatingOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [intro, setIntro] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  if (!activeProject) {
    return (
      <EmptyState
        title="No active project"
        description="Open or create a project first to generate a client clarification session."
        action={
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white"
          >
            View projects
          </button>
        }
      />
    );
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleOpenCreator = () => {
    setTitle(`Clarification Round ${activeProject.sessions.length + 1}`);
    setIntro(
      `Hi ${activeProject.clientName} — before we lock estimates and begin building, please confirm which direction best matches your goals for the highlighted phrases below.`
    );
    setSelectedIds(unresolvedAmbiguities.slice(0, 3).map((a) => a.id));
    setCreatingOpen(true);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) {
      pushToast('Select at least one unresolved phrase to include.', 'warning');
      return;
    }
    createClarificationSession(activeProject.id, title, intro, selectedIds);
    setCreatingOpen(false);
  };

  const getShareUrl = (sessionId: string) => {
    return `${window.location.origin}${window.location.pathname}#/clarify/${sessionId}`;
  };

  const handleCopyLink = async (sessionId: string) => {
    const url = getShareUrl(sessionId);
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Local clarification link copied');
    } catch {
      pushToast(`Link: #/clarify/${sessionId}`, 'info');
    }
  };

  return (
    <div className="space-y-9">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#20242C]">
            Clarification
          </h1>
          <p className="mt-1 text-[15px] text-[#777F8D]">
            Send open interpretations to your client, then review and approve responses with evidence.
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
            onClick={handleOpenCreator}
            disabled={unresolvedAmbiguities.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#5349C7] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            New session
          </button>
        </div>
      </div>

      {/* Clear local demonstration notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#ECEEF2] bg-white px-4 py-3 text-[13px] text-[#5C6472]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6258D9]" />
        <p className="leading-relaxed">
          <span className="font-semibold text-[#20242C]">Local demonstration workflow:</span>{' '}
          Shareable links open the client-facing portal at <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[12px]">/#/clarify/:sessionId</code>{' '}
          inside this browser using local storage — not live internet-wide multi-user syncing.
        </p>
      </div>

      {/* Create Session Composer */}
      {creatingOpen && (
        <form
          onSubmit={handleCreateSession}
          className="rounded-xl border border-[#D9D6F7] bg-white p-6 space-y-5"
        >
          <div>
            <h2 className="text-[16px] font-semibold text-[#20242C]">
              Create client clarification session
            </h2>
            <p className="mt-0.5 text-[13px] text-[#777F8D]">
              Select unresolved ambiguities to include. Selected Fork options will appear as choices.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                Session title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                Recipient
              </label>
              <input
                type="text"
                disabled
                value={activeProject.clientName}
                className="w-full rounded-lg border border-[#ECEEF2] bg-[#F8F9FB] px-3 py-2 text-[13.5px] text-[#777F8D]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
              Short introduction for client
            </label>
            <textarea
              rows={2}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[#20242C]">
              Unresolved phrases ({selectedIds.length} selected)
            </p>
            <div className="divide-y divide-[#ECEEF2] rounded-xl border border-[#ECEEF2]">
              {unresolvedAmbiguities.map((amb) => {
                const checked = selectedIds.includes(amb.id);
                const discussionCount = amb.forks.filter((f) => f.selectedForDiscussion).length;
                return (
                  <label
                    key={amb.id}
                    className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-[#FAFBFD]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(amb.id)}
                      className="mt-1 h-4 w-4 rounded accent-[#6258D9]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-semibold text-[#20242C]">
                          "{amb.phrase}"
                        </span>
                        <span className="text-[12px] text-[#777F8D]">
                          {discussionCount > 0
                            ? `${discussionCount} selected option${discussionCount === 1 ? '' : 's'}`
                            : `${amb.forks.length} interpretation options`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-[#777F8D]">{amb.suggestedQuestion}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#ECEEF2] pt-4">
            <button
              type="button"
              onClick={() => setCreatingOpen(false)}
              className="rounded-lg border border-[#ECEEF2] bg-white px-4 py-2 text-[13px] font-medium text-[#20242C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#6258D9] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#5349C7]"
            >
              Generate client link
            </button>
          </div>
        </form>
      )}

      {/* Sessions List */}
      <section className="space-y-5">
        {activeProject.sessions.length === 0 ? (
          <EmptyState
            title="No clarification sessions yet"
            description="Create a session from your project’s unresolved phrases to generate a minimal client-facing questionnaire."
            action={
              unresolvedAmbiguities.length > 0 ? (
                <button
                  type="button"
                  onClick={handleOpenCreator}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#5349C7]"
                >
                  <Plus className="h-4 w-4" />
                  Create first session
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/analyzer')}
                  className="rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#5349C7]"
                >
                  Analyze brief first
                </button>
              )
            }
          />
        ) : (
          activeProject.sessions.map((session) => {
            const pendingCount = session.answers.filter((a) => a.reviewStatus === 'pending').length;
            return (
              <div
                key={session.id}
                className="overflow-hidden rounded-xl border border-[#ECEEF2] bg-white"
              >
                {/* Session Header */}
                <div className="flex flex-col gap-4 border-b border-[#ECEEF2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15.5px] font-semibold text-[#20242C]">{session.title}</h3>
                      <Badge
                        tone={
                          session.status === 'reviewed'
                            ? 'success'
                            : pendingCount > 0
                              ? 'reference'
                              : 'warning'
                        }
                        dot
                      >
                        {session.status === 'reviewed'
                          ? 'Reviewed'
                          : pendingCount > 0
                            ? `${pendingCount} response${pendingCount === 1 ? '' : 's'} to review`
                            : 'Awaiting client'}
                      </Badge>
                    </div>
                    <p className="text-[12.5px] text-[#777F8D]">
                      {session.questions.length} question{session.questions.length === 1 ? '' : 's'} ·
                      Created {formatRelativeTime(session.createdAt)} · Route:{' '}
                      <code className="text-[#5C6472]">#/clarify/{session.id}</code>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(session.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy link
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/clarify/${session.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F1FC] px-3 py-1.5 text-[12.5px] font-medium text-[#4E44C6] hover:bg-[#E7E4FA]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open client portal
                    </button>
                  </div>
                </div>

                {/* Questions & Review Area */}
                <div className="divide-y divide-[#ECEEF2]">
                  {session.questions.map((q) => {
                    const ans = session.answers.find((a) => a.questionId === q.id);
                    const noteKey = `${session.id}:${q.id}`;
                    return (
                      <div key={q.id} className="px-5 py-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-medium uppercase tracking-wider text-[#98A0AE]">
                              Phrase: "{q.phrase}"
                            </p>
                            <p className="mt-0.5 text-[14px] font-medium text-[#20242C]">
                              {q.question}
                            </p>
                          </div>
                          {ans ? (
                            <Badge tone={REVIEW_BADGE[ans.reviewStatus]?.tone ?? 'neutral'} dot>
                              {REVIEW_BADGE[ans.reviewStatus]?.label ?? ans.reviewStatus}
                            </Badge>
                          ) : (
                            <Badge tone="neutral">No answer yet</Badge>
                          )}
                        </div>

                        {ans && (
                          <div className="rounded-lg border border-[#ECEEF2] bg-[#FAFBFD] p-4 space-y-3">
                            <div className="space-y-1 text-[13.5px]">
                              {ans.selectedOptionTitle && (
                                <p className="text-[#20242C]">
                                  <span className="font-medium text-[#777F8D]">Selected option: </span>
                                  <span className="font-semibold">{ans.selectedOptionTitle}</span>
                                </p>
                              )}
                              {ans.customAnswer && (
                                <p className="text-[#20242C]">
                                  <span className="font-medium text-[#777F8D]">Custom answer: </span>
                                  "{ans.customAnswer}"
                                </p>
                              )}
                              {ans.comment && (
                                <p className="text-[#39404D]">
                                  <span className="font-medium text-[#777F8D]">Client comment: </span>
                                  "{ans.comment}"
                                </p>
                              )}
                              <p className="text-[12px] text-[#98A0AE]">
                                Submitted {formatDateTime(ans.submittedAt)} — Submitted answers stay{' '}
                                <em>Client Proposed</em> until you explicitly approve them.
                              </p>
                            </div>

                            {ans.reviewStatus === 'pending' && (
                              <div className="space-y-2.5 border-t border-[#ECEEF2] pt-3">
                                <input
                                  type="text"
                                  value={reviewNotes[noteKey] ?? ''}
                                  onChange={(e) =>
                                    setReviewNotes((prev) => ({
                                      ...prev,
                                      [noteKey]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional review note (recorded in decision history)..."
                                  className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
                                />
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewClientAnswer(
                                        activeProject.id,
                                        session.id,
                                        q.id,
                                        'accepted',
                                        reviewNotes[noteKey]
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F7A54] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#196646]"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve & save evidence
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewClientAnswer(
                                        activeProject.id,
                                        session.id,
                                        q.id,
                                        'needs_clarification',
                                        reviewNotes[noteKey]
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#9A6316] hover:bg-[#FDF6E9]"
                                  >
                                    <HelpCircle className="h-3.5 w-3.5" />
                                    Request clarification
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewClientAnswer(
                                        activeProject.id,
                                        session.id,
                                        q.id,
                                        'rejected',
                                        reviewNotes[noteKey]
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#B23A48] hover:bg-[#FDF2F3]"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                </div>
                              </div>
                            )}

                            {ans.reviewStatus !== 'pending' && ans.reviewNote && (
                              <p className="text-[12.5px] text-[#5C6472]">
                                Review note: {ans.reviewNote}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Decision History */}
      {activeProject.decisionHistory.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#777F8D]" />
            <h2 className="text-[15px] font-semibold text-[#20242C]">Decision history</h2>
          </div>
          <div className="divide-y divide-[#ECEEF2] rounded-xl border border-[#ECEEF2] bg-white">
            {activeProject.decisionHistory.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span
                    className={cn(
                      'text-[12px] font-semibold uppercase tracking-wider',
                      entry.action === 'accepted'
                        ? 'text-[#1F7A54]'
                        : entry.action === 'rejected'
                          ? 'text-[#B23A48]'
                          : entry.action === 'needs_clarification'
                            ? 'text-[#9A6316]'
                            : 'text-[#2C5EA8]'
                    )}
                  >
                    {entry.action.replace('_', ' ')}
                  </span>
                  <p className="mt-0.5 text-[13.5px] text-[#20242C]">{entry.summary}</p>
                </div>
                <span className="shrink-0 text-[12px] text-[#98A0AE]">
                  {formatDateTime(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

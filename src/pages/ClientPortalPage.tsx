import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Logo } from '../components/ui/Logo';
import { cn } from '../lib/utils';

interface DraftResponse {
  selectedOptionId?: string;
  selectedOptionTitle?: string;
  customAnswer: string;
  comment: string;
}

export const ClientPortalPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { findSessionById, submitClientResponses, setActiveProjectId } = useApp();
  const navigate = useNavigate();

  const found = sessionId ? findSessionById(sessionId) : null;

  const [drafts, setDrafts] = useState<Record<string, DraftResponse>>(() => {
    const init: Record<string, DraftResponse> = {};
    if (found) {
      for (const q of found.session.questions) {
        const existing = found.session.answers.find((a) => a.questionId === q.id);
        init[q.id] = {
          selectedOptionId: existing?.selectedOptionId,
          selectedOptionTitle: existing?.selectedOptionTitle,
          customAnswer: existing?.customAnswer ?? '',
          comment: existing?.comment ?? '',
        };
      }
    }
    return init;
  });

  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = useMemo(() => {
    if (!found) return 0;
    return found.session.questions.filter((q) => {
      const d = drafts[q.id];
      return Boolean(d?.selectedOptionId || d?.customAnswer?.trim());
    }).length;
  }, [found, drafts]);

  if (!found) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] px-4 py-12 text-center">
        <Logo className="mb-6" />
        <div className="max-w-md rounded-xl border border-[#ECEEF2] bg-white p-8">
          <h1 className="text-[18px] font-semibold text-[#20242C]">
            Clarification session not found
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#777F8D]">
            This local demonstration link may have been cleared or belongs to a different browser
            session.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#5349C7]"
          >
            Return to BriefReady
          </button>
        </div>
      </div>
    );
  }

  const { project, session } = found;
  const totalQuestions = session.questions.length;
  const progressPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const updateDraft = (questionId: string, patch: Partial<DraftResponse>) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: {
        customAnswer: prev[questionId]?.customAnswer ?? '',
        comment: prev[questionId]?.comment ?? '',
        selectedOptionId: prev[questionId]?.selectedOptionId,
        selectedOptionTitle: prev[questionId]?.selectedOptionTitle,
        ...patch,
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missingRequired = session.questions.filter((q) => {
      if (!q.required) return false;
      const d = drafts[q.id];
      return !d?.selectedOptionId && !d?.customAnswer?.trim();
    });
    if (missingRequired.length > 0) {
      setError(
        `Please answer all required questions (${missingRequired.length} remaining) before submitting.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const payload = session.questions
      .filter((q) => {
        const d = drafts[q.id];
        return Boolean(d?.selectedOptionId || d?.customAnswer?.trim() || d?.comment?.trim());
      })
      .map((q) => ({
        questionId: q.id,
        selectedOptionId: drafts[q.id]?.selectedOptionId,
        selectedOptionTitle: drafts[q.id]?.selectedOptionTitle,
        customAnswer: drafts[q.id]?.customAnswer ?? '',
        comment: drafts[q.id]?.comment ?? '',
      }));

    const res = submitClientResponses(session.id, payload);
    if (!res.ok) {
      setError(res.error ?? 'Could not submit responses.');
      return;
    }
    setError('');
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#20242C]">
      {/* Standalone minimal client header — NO internal sidebar */}
      <header className="border-b border-[#ECEEF2] bg-white">
        <div className="mx-auto flex h-[60px] max-w-[740px] items-center justify-between px-5">
          <Logo />
          <span className="text-[12px] font-medium text-[#777F8D]">
            Client Clarification Portal · Local Demo
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[740px] px-5 py-10">
        {submitted ? (
          <div className="animate-fade-in rounded-xl border border-[#ECEEF2] bg-white p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF8F3] text-[#1F7A54]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-[22px] font-semibold text-[#20242C]">
              Thank you — your responses are saved
            </h1>
            <p className="mx-auto max-w-md text-[14.5px] leading-relaxed text-[#777F8D]">
              Your selections for <strong className="text-[#20242C]">{project.name}</strong> have
              been recorded as <em>Client Proposed</em>. Nothing is finalized until reviewed and
              approved together.
            </p>
            <div className="pt-3 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveProjectId(project.id);
                  navigate('/clarification');
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#6258D9] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#5349C7]"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to freelancer workspace
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Intro */}
            <div className="space-y-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6258D9]">
                {project.name}
              </p>
              <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#20242C]">
                {session.title}
              </h1>
              <p className="text-[15px] leading-relaxed text-[#5C6472]">{session.intro}</p>
            </div>

            {/* Progress bar */}
            <div className="rounded-xl border border-[#ECEEF2] bg-white px-5 py-3.5 space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[#20242C]">
                  {answeredCount} of {totalQuestions} answered
                </span>
                <span className="tabular-nums text-[#777F8D]">{progressPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                <div
                  className="h-full rounded-full bg-[#6258D9] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#F1CDD1] bg-[#FDF2F3] px-4 py-3 text-[13.5px] text-[#8E2A36]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B23A48]" />
                <p>{error}</p>
              </div>
            )}

            {/* Question Blocks */}
            <div className="space-y-6">
              {session.questions.map((q, index) => {
                const draft = drafts[q.id] ?? { customAnswer: '', comment: '' };
                return (
                  <section
                    key={q.id}
                    className="rounded-xl border border-[#ECEEF2] bg-white p-6 space-y-5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-[#6258D9]">
                          Question {index + 1} of {totalQuestions}
                        </span>
                        {q.required ? (
                          <span className="font-medium text-[#B23A48]">Required</span>
                        ) : (
                          <span className="text-[#98A0AE]">Optional</span>
                        )}
                      </div>
                      <p className="inline-block rounded-md bg-[#FDF4E3] px-2.5 py-1 text-[13px] font-medium text-[#5C3D0C]">
                        Original phrase: "{q.phrase}"
                      </p>
                      <h2 className="text-[16px] font-semibold leading-snug text-[#20242C]">
                        {q.question}
                      </h2>
                    </div>

                    {/* Interpretation Options */}
                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const selected = draft.selectedOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateDraft(q.id, {
                                selectedOptionId: opt.id,
                                selectedOptionTitle: opt.title,
                              })
                            }
                            className={cn(
                              'w-full rounded-xl border p-4 text-left transition-colors',
                              selected
                                ? 'border-[#6258D9] bg-[#F7F6FE]'
                                : 'border-[#ECEEF2] bg-white hover:border-[#D5D9E2] hover:bg-[#FAFBFD]'
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      'text-[11.5px] font-semibold uppercase tracking-wider',
                                      selected ? 'text-[#6258D9]' : 'text-[#98A0AE]'
                                    )}
                                  >
                                    {opt.label}
                                  </span>
                                  <span className="text-[14.5px] font-semibold text-[#20242C]">
                                    {opt.title}
                                  </span>
                                </div>
                                <p className="mt-1 text-[13.5px] leading-relaxed text-[#5C6472]">
                                  {opt.description}
                                </p>
                              </div>
                              {opt.estimatedHours !== undefined && (
                                <span className="shrink-0 text-[12.5px] font-medium tabular-nums text-[#777F8D]">
                                  ~{opt.estimatedHours}h est.
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Answer + Optional Comment */}
                    <div className="grid gap-4 pt-1 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[12.5px] font-medium text-[#5C6472]">
                          Or write your own preference
                        </label>
                        <input
                          type="text"
                          value={draft.customAnswer}
                          onChange={(e) =>
                            updateDraft(q.id, {
                              customAnswer: e.target.value,
                              ...(e.target.value.trim()
                                ? { selectedOptionId: undefined, selectedOptionTitle: undefined }
                                : {}),
                            })
                          }
                          placeholder="Custom answer..."
                          className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[12.5px] font-medium text-[#5C6472]">
                          Optional comment
                        </label>
                        <input
                          type="text"
                          value={draft.comment}
                          onChange={(e) => updateDraft(q.id, { comment: e.target.value })}
                          placeholder="Any context, links, or deadlines..."
                          className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:border-[#6258D9] focus:outline-none"
                        />
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#ECEEF2] pt-6">
              <button
                type="button"
                onClick={() => {
                  setActiveProjectId(project.id);
                  navigate('/clarification');
                }}
                className="text-[13px] font-medium text-[#777F8D] hover:text-[#20242C]"
              >
                Back to workspace
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#6258D9] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#5349C7]"
              >
                Submit clarification responses
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};

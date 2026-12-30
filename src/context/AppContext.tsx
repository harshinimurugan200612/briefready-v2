import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityEntry,
  AmbiguityItem,
  AppSettings,
  ClarificationQuestion,
  ClientAnswer,
  EvidenceRecord,
  ForkOption,
  Project,
  ReadinessWeights,
  RequirementItem,
} from '../types/briefready';
import { createDemoData } from '../data/demoData';
import { analyzeBrief } from '../lib/analysisEngine';
import { canConfirmRequirement } from '../lib/evidence';
import { calculateReadiness } from '../lib/readiness';
import {
  clearAllStorage,
  DEFAULT_SETTINGS,
  loadActiveProjectId,
  loadActivity,
  loadProjects,
  loadSettings,
  saveActiveProjectId,
  saveActivity,
  saveProjects,
  saveSettings,
} from '../lib/storage';
import { generateId } from '../lib/utils';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface ConfirmModalState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface CreateProjectInput {
  name: string;
  clientName: string;
  projectType: string;
  originalBrief: string;
  deadline?: string;
  budget?: string;
  hourlyRate?: number;
}

interface AppContextValue {
  projects: Project[];
  activeProject: Project | null;
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateReadinessWeights: (weights: ReadinessWeights) => void;
  activity: ActivityEntry[];
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  confirmState: ConfirmModalState | null;
  askConfirm: (cfg: Omit<ConfirmModalState, 'open'>) => void;
  closeConfirm: () => void;

  // Project actions
  createProject: (input: CreateProjectInput) => Project;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  runBriefAnalysis: (projectId: string, briefOverride?: string) => AmbiguityItem[];
  toggleMissingInfoResolved: (projectId: string, missingId: string) => void;

  // Fork Explorer actions
  updateForkOption: (
    projectId: string,
    ambiguityId: string,
    forkId: string,
    patch: Partial<ForkOption>
  ) => void;
  addForkOption: (
    projectId: string,
    ambiguityId: string,
    fork: Omit<ForkOption, 'id' | 'label'>
  ) => void;
  removeForkOption: (projectId: string, ambiguityId: string, forkId: string) => void;
  toggleForkForDiscussion: (projectId: string, ambiguityId: string, forkId: string) => void;

  // Clarification session actions
  createClarificationSession: (
    projectId: string,
    title: string,
    intro: string,
    ambiguityIds: string[]
  ) => string;
  submitClientResponses: (
    sessionId: string,
    responses: Array<{
      questionId: string;
      selectedOptionId?: string;
      selectedOptionTitle?: string;
      customAnswer: string;
      comment: string;
    }>
  ) => { ok: boolean; error?: string };
  reviewClientAnswer: (
    projectId: string,
    sessionId: string,
    questionId: string,
    decision: 'accepted' | 'needs_clarification' | 'rejected',
    note?: string
  ) => void;
  findSessionById: (sessionId: string) => { project: Project; session: Project['sessions'][number] } | null;

  // Requirement actions
  addRequirement: (
    projectId: string,
    req: Omit<RequirementItem, 'id' | 'updatedAt' | 'status' | 'evidence'> & {
      evidence?: EvidenceRecord[];
    }
  ) => void;
  updateRequirementStatus: (
    projectId: string,
    requirementId: string,
    status: RequirementItem['status']
  ) => { ok: boolean; reason?: string };
  attachEvidenceToRequirement: (
    projectId: string,
    requirementId: string,
    record: Omit<EvidenceRecord, 'id' | 'recordedAt'>
  ) => void;
  deleteRequirement: (projectId: string, requirementId: string) => void;

  // Demo reset
  resetDemoData: () => void;
  getReadiness: (project: Project) => ReturnType<typeof calculateReadiness>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>(() => {
    const stored = loadProjects();
    if (stored && stored.length > 0) return stored;
    const demo = createDemoData();
    saveProjects(demo.projects);
    saveActivity(demo.activity);
    return demo.projects;
  });

  const [activity, setActivity] = useState<ActivityEntry[]>(() => {
    const stored = loadActivity();
    if (stored) return stored;
    return createDemoData().activity;
  });

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(() => {
    const storedId = loadActiveProjectId();
    if (storedId) return storedId;
    return projects[0]?.id ?? null;
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmModalState | null>(null);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveActivity(activity);
  }, [activity]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  const setActiveProjectId = useCallback((id: string | null) => {
    setActiveProjectIdState(id);
  }, []);

  const activeProject = useMemo(() => {
    if (!projects.length) return null;
    return projects.find((p) => p.id === activeProjectId) ?? projects[0];
  }, [projects, activeProjectId]);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const logActivity = useCallback(
    (entry: Omit<ActivityEntry, 'id' | 'timestamp'>) => {
      setActivity((prev) => [
        { ...entry, id: generateId('act'), timestamp: new Date().toISOString() },
        ...prev.slice(0, 49),
      ]);
    },
    []
  );

  const askConfirm = useCallback((cfg: Omit<ConfirmModalState, 'open'>) => {
    setConfirmState({ ...cfg, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateReadinessWeights = useCallback((weights: ReadinessWeights) => {
    setSettings((prev) => ({ ...prev, readinessWeights: weights }));
  }, []);

  const getReadiness = useCallback(
    (project: Project) => calculateReadiness(project, settings.readinessWeights),
    [settings.readinessWeights]
  );

  const createProject = useCallback(
    (input: CreateProjectInput): Project => {
      const now = new Date().toISOString();
      const newProject: Project = {
        id: generateId('proj'),
        name: input.name.trim(),
        clientName: input.clientName.trim(),
        projectType: input.projectType.trim() || 'Web Application',
        originalBrief: input.originalBrief.trim(),
        deadline: input.deadline?.trim() || undefined,
        budget: input.budget?.trim() || undefined,
        hourlyRate: input.hourlyRate ?? settings.defaultHourlyRate,
        isDemo: false,
        createdAt: now,
        updatedAt: now,
        ambiguities: [],
        missingInfo: [],
        contradictions: [],
        requirements: [],
        sessions: [],
        decisionHistory: [],
        planningAssumptions: [],
        exclusions: [],
        objectives: [],
      };
      setProjects((prev) => [newProject, ...prev]);
      setActiveProjectIdState(newProject.id);
      logActivity({
        projectId: newProject.id,
        projectName: newProject.name,
        message: 'Project created',
        detail: `Client: ${newProject.clientName}`,
        type: 'create',
      });
      pushToast(`Created "${newProject.name}"`);
      return newProject;
    },
    [logActivity, pushToast, settings.defaultHourlyRate]
  );

  const updateProject = useCallback((projectId: string, patch: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      )
    );
  }, []);

  const deleteProject = useCallback(
    (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== projectId);
        if (activeProjectId === projectId) {
          setActiveProjectIdState(next[0]?.id ?? null);
        }
        return next;
      });
      if (target) {
        logActivity({
          message: `Deleted project "${target.name}"`,
          type: 'update',
        });
        pushToast(`Deleted "${target.name}"`, 'info');
      }
    },
    [activeProjectId, logActivity, projects, pushToast]
  );

  const runBriefAnalysis = useCallback(
    (projectId: string, briefOverride?: string): AmbiguityItem[] => {
      let detected: AmbiguityItem[] = [];
      let projectName = '';
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          projectName = p.name;
          const textToAnalyze = briefOverride !== undefined ? briefOverride : p.originalBrief;
          const result = analyzeBrief(textToAnalyze, {
            deadline: p.deadline,
            budget: p.budget,
            existingAmbiguities:
              textToAnalyze === p.originalBrief ? p.ambiguities : undefined,
            existingMissing: p.missingInfo,
          });
          detected = result.ambiguities;
          return {
            ...p,
            originalBrief: textToAnalyze,
            ambiguities: result.ambiguities,
            missingInfo: result.missingInfo,
            contradictions: result.contradictions,
            lastAnalyzedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        })
      );
      if (projectName) {
        logActivity({
          projectId,
          projectName,
          message: 'Brief analyzed',
          detail: `${detected.length} ambiguous or reference phrase${detected.length === 1 ? '' : 's'} detected.`,
          type: 'analyze',
        });
      }
      return detected;
    },
    [logActivity]
  );

  const toggleMissingInfoResolved = useCallback((projectId: string, missingId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: new Date().toISOString(),
          missingInfo: p.missingInfo.map((m) =>
            m.id === missingId ? { ...m, resolved: !m.resolved } : m
          ),
        };
      })
    );
  }, []);

  const updateForkOption = useCallback(
    (projectId: string, ambiguityId: string, forkId: string, patch: Partial<ForkOption>) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            ambiguities: p.ambiguities.map((a) => {
              if (a.id !== ambiguityId) return a;
              return {
                ...a,
                forks: a.forks.map((f) =>
                  f.id === forkId ? { ...f, ...patch, isEdited: true } : f
                ),
              };
            }),
          };
        })
      );
    },
    []
  );

  const addForkOption = useCallback(
    (projectId: string, ambiguityId: string, fork: Omit<ForkOption, 'id' | 'label'>) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            ambiguities: p.ambiguities.map((a) => {
              if (a.id !== ambiguityId) return a;
              const nextLetter = String.fromCharCode(65 + a.forks.length);
              return {
                ...a,
                forks: [
                  ...a.forks,
                  { ...fork, id: generateId('fork'), label: `Option ${nextLetter}` },
                ],
              };
            }),
          };
        })
      );
      pushToast('Added interpretation option');
    },
    [pushToast]
  );

  const removeForkOption = useCallback(
    (projectId: string, ambiguityId: string, forkId: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            ambiguities: p.ambiguities.map((a) => {
              if (a.id !== ambiguityId) return a;
              const remaining = a.forks
                .filter((f) => f.id !== forkId)
                .map((f, idx) => ({ ...f, label: `Option ${String.fromCharCode(65 + idx)}` }));
              return { ...a, forks: remaining };
            }),
          };
        })
      );
      pushToast('Removed interpretation option', 'info');
    },
    [pushToast]
  );

  const toggleForkForDiscussion = useCallback(
    (projectId: string, ambiguityId: string, forkId: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            ambiguities: p.ambiguities.map((a) => {
              if (a.id !== ambiguityId) return a;
              return {
                ...a,
                forks: a.forks.map((f) =>
                  f.id === forkId ? { ...f, selectedForDiscussion: !f.selectedForDiscussion } : f
                ),
              };
            }),
          };
        })
      );
    },
    []
  );

  const createClarificationSession = useCallback(
    (projectId: string, title: string, intro: string, ambiguityIds: string[]): string => {
      const sessionId = `clr-${generateId('s').slice(2, 12)}`;
      let projectName = '';
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          projectName = p.name;
          const selectedAmbs = p.ambiguities.filter((a) => ambiguityIds.includes(a.id));
          const questions: ClarificationQuestion[] = selectedAmbs.map((a) => {
            const picked = a.forks.filter((f) => f.selectedForDiscussion);
            const sourceForks = picked.length > 0 ? picked : a.forks;
            return {
              id: generateId('q'),
              ambiguityId: a.id,
              phrase: a.phrase,
              question: a.suggestedQuestion,
              options: sourceForks.map((f) => ({
                id: f.id,
                label: f.label,
                title: f.title,
                description: f.description,
                estimatedHours: f.estimatedHours,
              })),
              required: true,
            };
          });
          const newSession = {
            id: sessionId,
            projectId,
            title: title.trim() || `Clarification Session — Round ${p.sessions.length + 1}`,
            intro:
              intro.trim() ||
              `Please review these phrases from the brief and select the option that best matches your expectations. Nothing is finalized until we review and approve together.`,
            createdAt: new Date().toISOString(),
            status: 'sent' as const,
            questions,
            answers: [],
            clientName: p.clientName,
          };
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            sessions: [newSession, ...p.sessions],
            ambiguities: p.ambiguities.map((a) =>
              ambiguityIds.includes(a.id) && a.status === 'open'
                ? { ...a, status: 'awaiting_client' }
                : a
            ),
          };
        })
      );
      if (projectName) {
        logActivity({
          projectId,
          projectName,
          message: 'Created clarification session',
          detail: `${ambiguityIds.length} question${ambiguityIds.length === 1 ? '' : 's'} ready to share locally.`,
          type: 'clarify',
        });
      }
      pushToast('Clarification session created');
      return sessionId;
    },
    [logActivity, pushToast]
  );

  const findSessionById = useCallback(
    (sessionId: string) => {
      for (const project of projects) {
        const session = project.sessions.find((s) => s.id === sessionId);
        if (session) return { project, session };
      }
      return null;
    },
    [projects]
  );

  const submitClientResponses = useCallback(
    (
      sessionId: string,
      responses: Array<{
        questionId: string;
        selectedOptionId?: string;
        selectedOptionTitle?: string;
        customAnswer: string;
        comment: string;
      }>
    ): { ok: boolean; error?: string } => {
      const found = findSessionById(sessionId);
      if (!found) return { ok: false, error: 'Clarification session was not found.' };
      if (found.session.status === 'submitted' && found.session.answers.some((a) => a.reviewStatus === 'accepted')) {
        return { ok: false, error: 'This session has already been reviewed and locked.' };
      }
      const now = new Date().toISOString();
      const answers: ClientAnswer[] = responses.map((r) => ({
        questionId: r.questionId,
        selectedOptionId: r.selectedOptionId,
        selectedOptionTitle: r.selectedOptionTitle,
        customAnswer: r.customAnswer.trim(),
        comment: r.comment.trim(),
        submittedAt: now,
        reviewStatus: 'pending',
      }));

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== found.project.id) return p;
          const session = p.sessions.find((s) => s.id === sessionId);
          if (!session) return p;

          const updatedLogs = answers.map((ans) => {
            const q = session.questions.find((qq) => qq.id === ans.questionId);
            return {
              id: generateId('dec'),
              sessionId,
              questionId: ans.questionId,
              phrase: q?.phrase ?? 'Clarification item',
              action: 'submitted' as const,
              summary: `Client proposed "${ans.selectedOptionTitle || ans.customAnswer || 'Response'}" (awaiting review).`,
              timestamp: now,
            };
          });

          const ambIdsWithAnswer = new Set(
            session.questions
              .filter((q) => answers.some((a) => a.questionId === q.id))
              .map((q) => q.ambiguityId)
              .filter(Boolean)
          );

          // Update linked requirements to Client proposed (NEVER auto-Confirmed!)
          const updatedRequirements = p.requirements.map((req) => {
            if (!req.linkedAmbiguityId || !ambIdsWithAnswer.has(req.linkedAmbiguityId)) return req;
            if (req.status === 'Confirmed') return req;
            const q = session.questions.find((qq) => qq.ambiguityId === req.linkedAmbiguityId);
            const ans = answers.find((a) => a.questionId === q?.id);
            return {
              ...req,
              status: 'Client proposed' as const,
              proposedText: `${ans?.selectedOptionTitle || ans?.customAnswer || ''}${ans?.comment ? ` — "${ans.comment}"` : ''}`,
              updatedAt: now,
            };
          });

          return {
            ...p,
            updatedAt: now,
            sessions: p.sessions.map((s) =>
              s.id === sessionId ? { ...s, status: 'submitted', submittedAt: now, answers } : s
            ),
            ambiguities: p.ambiguities.map((a) =>
              ambIdsWithAnswer.has(a.id) && a.status !== 'resolved'
                ? { ...a, status: 'client_proposed' }
                : a
            ),
            requirements: updatedRequirements,
            decisionHistory: [...updatedLogs, ...p.decisionHistory],
          };
        })
      );

      logActivity({
        projectId: found.project.id,
        projectName: found.project.name,
        message: 'Client submitted clarification responses',
        detail: `${answers.length} answer${answers.length === 1 ? '' : 's'} marked Client Proposed (pending approval).`,
        type: 'clarify',
      });
      return { ok: true };
    },
    [findSessionById, logActivity]
  );

  const reviewClientAnswer = useCallback(
    (
      projectId: string,
      sessionId: string,
      questionId: string,
      decision: 'accepted' | 'needs_clarification' | 'rejected',
      note?: string
    ) => {
      const now = new Date().toISOString();
      let projectName = '';
      let phraseLabel = '';

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          projectName = p.name;
          const session = p.sessions.find((s) => s.id === sessionId);
          const question = session?.questions.find((q) => q.id === questionId);
          const answer = session?.answers.find((a) => a.questionId === questionId);
          if (!session || !question || !answer) return p;
          phraseLabel = question.phrase;

          const exactQuoteParts: string[] = [];
          if (answer.selectedOptionTitle) exactQuoteParts.push(`Selected: ${answer.selectedOptionTitle}`);
          if (answer.customAnswer) exactQuoteParts.push(`Custom answer: ${answer.customAnswer}`);
          if (answer.comment) exactQuoteParts.push(`Client note: ${answer.comment}`);
          const quoteText = exactQuoteParts.join(' | ') || 'Client clarification submitted';

          const updatedSessions = p.sessions.map((s) => {
            if (s.id !== sessionId) return s;
            const nextAnswers = s.answers.map((a) =>
              a.questionId === questionId
                ? { ...a, reviewStatus: decision, reviewNote: note, reviewedAt: now }
                : a
            );
            const allReviewed = nextAnswers.every((a) => a.reviewStatus !== 'pending');
            return {
              ...s,
              status: allReviewed ? ('reviewed' as const) : s.status,
              answers: nextAnswers,
            };
          });

          const updatedAmbiguities = p.ambiguities.map((a) => {
            if (a.id !== question.ambiguityId) return a;
            if (decision === 'accepted') {
              return { ...a, status: 'resolved' as const, kind: 'resolved' as const };
            }
            if (decision === 'needs_clarification') {
              return { ...a, status: 'awaiting_client' as const };
            }
            return { ...a, status: 'open' as const };
          });

          let updatedRequirements = [...p.requirements];
          if (decision === 'accepted') {
            const newEvidence: EvidenceRecord = {
              id: generateId('ev'),
              type: 'approved_decision',
              quote: quoteText,
              sourceLabel: `${session.title} (Client response approved by ${settings.userName})`,
              sourceId: session.id,
              recordedAt: now,
              verifiedBy: settings.userName,
            };

            const existingIdx = updatedRequirements.findIndex(
              (r) => r.linkedAmbiguityId && r.linkedAmbiguityId === question.ambiguityId
            );
            if (existingIdx >= 0) {
              const existing = updatedRequirements[existingIdx];
              updatedRequirements[existingIdx] = {
                ...existing,
                status: 'Confirmed',
                description:
                  answer.selectedOptionTitle
                    ? `${existing.description} Agreed direction: ${answer.selectedOptionTitle}.`
                    : existing.description,
                evidence: [...existing.evidence, newEvidence],
                updatedAt: now,
              };
            } else {
              updatedRequirements.unshift({
                id: generateId('req'),
                name: `Clarified scope for "${question.phrase}"`,
                description:
                  answer.selectedOptionTitle ||
                  answer.customAnswer ||
                  'Approved from client clarification response.',
                category: 'Scope',
                status: 'Confirmed',
                isCritical: Boolean(
                  p.ambiguities.find((a) => a.id === question.ambiguityId)?.isCritical
                ),
                linkedAmbiguityId: question.ambiguityId,
                evidence: [newEvidence],
                updatedAt: now,
              });
            }
          } else if (decision === 'rejected') {
            updatedRequirements = updatedRequirements.map((r) =>
              r.linkedAmbiguityId === question.ambiguityId
                ? { ...r, status: 'Rejected' as const, updatedAt: now }
                : r
            );
          } else {
            updatedRequirements = updatedRequirements.map((r) =>
              r.linkedAmbiguityId === question.ambiguityId
                ? { ...r, status: 'Awaiting response' as const, updatedAt: now }
                : r
            );
          }

          const actionSummary =
            decision === 'accepted'
              ? `Approved client response for "${question.phrase}" and saved as evidence-backed Confirmed requirement.`
              : decision === 'needs_clarification'
                ? `Requested further clarification on "${question.phrase}".`
                : `Rejected proposed response for "${question.phrase}".`;

          return {
            ...p,
            updatedAt: now,
            sessions: updatedSessions,
            ambiguities: updatedAmbiguities,
            requirements: updatedRequirements,
            decisionHistory: [
              {
                id: generateId('dec'),
                sessionId,
                questionId,
                phrase: question.phrase,
                action: decision,
                summary: note ? `${actionSummary} Note: ${note}` : actionSummary,
                timestamp: now,
              },
              ...p.decisionHistory,
            ],
          };
        })
      );

      if (projectName) {
        logActivity({
          projectId,
          projectName,
          message:
            decision === 'accepted'
              ? `Approved evidence for "${phraseLabel}"`
              : decision === 'needs_clarification'
                ? `Requested more detail on "${phraseLabel}"`
                : `Rejected proposal for "${phraseLabel}"`,
          detail: note,
          type: decision === 'accepted' ? 'confirm' : decision === 'rejected' ? 'reject' : 'clarify',
        });
      }
      pushToast(
        decision === 'accepted'
          ? 'Approved — requirement confirmed with evidence'
          : decision === 'needs_clarification'
            ? 'Marked as needing further clarification'
            : 'Response rejected',
        decision === 'accepted' ? 'success' : 'info'
      );
    },
    [logActivity, pushToast, settings.userName]
  );

  const addRequirement = useCallback(
    (
      projectId: string,
      req: Omit<RequirementItem, 'id' | 'updatedAt' | 'status' | 'evidence'> & {
        evidence?: EvidenceRecord[];
      }
    ) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const nextReq: RequirementItem = {
            ...req,
            id: generateId('req'),
            status: 'Open',
            evidence: req.evidence ?? [],
            updatedAt: now,
          };
          return { ...p, updatedAt: now, requirements: [nextReq, ...p.requirements] };
        })
      );
      pushToast('Requirement added');
    },
    [pushToast]
  );

  const updateRequirementStatus = useCallback(
    (
      projectId: string,
      requirementId: string,
      status: RequirementItem['status']
    ): { ok: boolean; reason?: string } => {
      const proj = projects.find((p) => p.id === projectId);
      const req = proj?.requirements.find((r) => r.id === requirementId);
      if (!proj || !req) return { ok: false, reason: 'Requirement not found.' };

      if (status === 'Confirmed') {
        const check = canConfirmRequirement(req);
        if (!check.allowed) {
          return { ok: false, reason: check.reason };
        }
      }

      const now = new Date().toISOString();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: now,
            requirements: p.requirements.map((r) =>
              r.id === requirementId ? { ...r, status, updatedAt: now } : r
            ),
          };
        })
      );

      logActivity({
        projectId,
        projectName: proj.name,
        message: `Updated "${req.name}" → ${status}`,
        type: status === 'Confirmed' ? 'confirm' : status === 'Rejected' ? 'reject' : 'update',
      });
      pushToast(`Status updated to ${status}`);
      return { ok: true };
    },
    [logActivity, projects, pushToast]
  );

  const attachEvidenceToRequirement = useCallback(
    (
      projectId: string,
      requirementId: string,
      record: Omit<EvidenceRecord, 'id' | 'recordedAt'>
    ) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: now,
            requirements: p.requirements.map((r) => {
              if (r.id !== requirementId) return r;
              return {
                ...r,
                updatedAt: now,
                evidence: [
                  ...r.evidence,
                  { ...record, id: generateId('ev'), recordedAt: now },
                ],
              };
            }),
          };
        })
      );
      pushToast('Supporting evidence attached');
    },
    [pushToast]
  );

  const deleteRequirement = useCallback(
    (projectId: string, requirementId: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            requirements: p.requirements.filter((r) => r.id !== requirementId),
          };
        })
      );
      pushToast('Requirement removed', 'info');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    clearAllStorage();
    const demo = createDemoData();
    setProjects(demo.projects);
    setActivity(demo.activity);
    setSettings(DEFAULT_SETTINGS);
    setActiveProjectIdState(demo.projects[0]?.id ?? null);
    saveProjects(demo.projects);
    saveActivity(demo.activity);
    saveSettings(DEFAULT_SETTINGS);
    pushToast('Demonstration workspace restored');
  }, [pushToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      projects,
      activeProject,
      activeProjectId: activeProject?.id ?? null,
      setActiveProjectId,
      settings,
      updateSettings,
      updateReadinessWeights,
      activity,
      toasts,
      pushToast,
      dismissToast,
      confirmState,
      askConfirm,
      closeConfirm,
      createProject,
      updateProject,
      deleteProject,
      runBriefAnalysis,
      toggleMissingInfoResolved,
      updateForkOption,
      addForkOption,
      removeForkOption,
      toggleForkForDiscussion,
      createClarificationSession,
      submitClientResponses,
      reviewClientAnswer,
      findSessionById,
      addRequirement,
      updateRequirementStatus,
      attachEvidenceToRequirement,
      deleteRequirement,
      resetDemoData,
      getReadiness,
    }),
    [
      projects,
      activeProject,
      setActiveProjectId,
      settings,
      updateSettings,
      updateReadinessWeights,
      activity,
      toasts,
      pushToast,
      dismissToast,
      confirmState,
      askConfirm,
      closeConfirm,
      createProject,
      updateProject,
      deleteProject,
      runBriefAnalysis,
      toggleMissingInfoResolved,
      updateForkOption,
      addForkOption,
      removeForkOption,
      toggleForkForDiscussion,
      createClarificationSession,
      submitClientResponses,
      reviewClientAnswer,
      findSessionById,
      addRequirement,
      updateRequirementStatus,
      attachEvidenceToRequirement,
      deleteRequirement,
      resetDemoData,
      getReadiness,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

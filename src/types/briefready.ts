export type ProjectStatus = 'Draft' | 'Needs Clarity' | 'Awaiting Client' | 'In Review' | 'Ready to Start';

export type HighlightKind = 'ambiguity' | 'reference' | 'critical' | 'resolved';

export type AmbiguityCategory =
  | 'Design'
  | 'Functionality'
  | 'Timeline'
  | 'Quantity'
  | 'Reference'
  | 'Scope';

export type ComplexityLevel = 'Low' | 'Medium' | 'High';

export interface ForkOption {
  id: string;
  label: string; // e.g., "Option A"
  title: string;
  description: string;
  deliverables: string[];
  exclusions: string[];
  estimatedHours: number;
  complexity: ComplexityLevel;
  dependencies: string[];
  selectedForDiscussion: boolean;
  isEdited?: boolean;
}

export interface AmbiguityItem {
  id: string;
  phrase: string; // Exact substring from originalBrief
  start: number;
  end: number;
  category: AmbiguityCategory;
  kind: HighlightKind;
  isCritical: boolean;
  explanation: string;
  suggestedQuestion: string;
  impactSummary: string;
  forks: ForkOption[];
  status: 'open' | 'awaiting_client' | 'client_proposed' | 'resolved';
  linkedRequirementId?: string;
}

export interface MissingInfoItem {
  id: string;
  key:
    | 'deliverables'
    | 'pages'
    | 'content'
    | 'deadline'
    | 'budget'
    | 'roles'
    | 'technical'
    | 'acceptance';
  label: string;
  description: string;
  isCritical: boolean;
  suggestedQuestion: string;
  resolved: boolean;
}

export interface ContradictionItem {
  id: string;
  title: string;
  phrases: string[];
  explanation: string;
  severity: 'warning' | 'critical';
}

export type RequirementStatus =
  | 'Open'
  | 'Awaiting response'
  | 'Client proposed'
  | 'Confirmed'
  | 'Rejected';

export type EvidenceType = 'original_quote' | 'client_clarification' | 'approved_decision';

export interface EvidenceRecord {
  id: string;
  type: EvidenceType;
  quote: string;
  sourceLabel: string;
  sourceId?: string;
  recordedAt: string;
  verifiedBy?: string;
}

export interface RequirementItem {
  id: string;
  name: string;
  description: string;
  category:
    | 'Scope'
    | 'Deliverables'
    | 'Timeline'
    | 'Budget'
    | 'Technical'
    | 'Responsibilities'
    | 'Acceptance';
  status: RequirementStatus;
  isCritical: boolean;
  evidence: EvidenceRecord[];
  linkedAmbiguityId?: string;
  proposedText?: string;
  notes?: string;
  updatedAt: string;
}

export interface ClarificationQuestion {
  id: string;
  ambiguityId?: string;
  phrase: string;
  question: string;
  options: {
    id: string;
    label: string;
    title: string;
    description: string;
    estimatedHours?: number;
  }[];
  required: boolean;
}

export interface ClientAnswer {
  questionId: string;
  selectedOptionId?: string;
  selectedOptionTitle?: string;
  customAnswer: string;
  comment: string;
  submittedAt: string;
  reviewStatus: 'pending' | 'accepted' | 'needs_clarification' | 'rejected';
  reviewNote?: string;
  reviewedAt?: string;
}

export interface DecisionLogEntry {
  id: string;
  sessionId: string;
  questionId: string;
  phrase: string;
  action: 'submitted' | 'accepted' | 'needs_clarification' | 'rejected';
  summary: string;
  timestamp: string;
}

export interface ClarificationSession {
  id: string;
  projectId: string;
  title: string;
  intro: string;
  createdAt: string;
  status: 'draft' | 'sent' | 'submitted' | 'reviewed';
  questions: ClarificationQuestion[];
  answers: ClientAnswer[];
  submittedAt?: string;
  clientName: string;
}

export interface ReadinessWeights {
  scopeClarity: number;
  deliverables: number;
  deadline: number;
  budget: number;
  technical: number;
  responsibilities: number;
  acceptance: number;
}

export interface ReadinessResult {
  score: number;
  statusLabel: ProjectStatus;
  canStart: boolean;
  breakdown: {
    key: keyof ReadinessWeights;
    label: string;
    weight: number;
    score: number; // 0..100
    detail: string;
  }[];
  blockers: string[];
  recommendedNextAction: string;
}

export interface ActivityEntry {
  id: string;
  projectId?: string;
  projectName?: string;
  message: string;
  detail?: string;
  timestamp: string;
  type: 'create' | 'analyze' | 'clarify' | 'confirm' | 'reject' | 'export' | 'update';
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  projectType: string;
  originalBrief: string;
  deadline?: string;
  budget?: string;
  hourlyRate?: number;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
  lastAnalyzedAt?: string;
  ambiguities: AmbiguityItem[];
  missingInfo: MissingInfoItem[];
  contradictions: ContradictionItem[];
  requirements: RequirementItem[];
  sessions: ClarificationSession[];
  decisionHistory: DecisionLogEntry[];
  planningAssumptions: string[];
  exclusions: string[];
  objectives: string[];
}

export interface AppSettings {
  workspaceName: string;
  userName: string;
  userRole: string;
  defaultHourlyRate?: number;
  readinessWeights: ReadinessWeights;
}

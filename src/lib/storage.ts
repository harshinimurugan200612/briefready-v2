import { ActivityEntry, AppSettings, Project } from '../types/briefready';
import { DEFAULT_READINESS_WEIGHTS } from './readiness';

const STORAGE_KEYS = {
  projects: 'briefready_v2_projects',
  settings: 'briefready_v2_settings',
  activity: 'briefready_v2_activity',
  activeProjectId: 'briefready_v2_active_project',
};

export const DEFAULT_SETTINGS: AppSettings = {
  workspaceName: 'Studio Clear',
  userName: 'Alex Morgan',
  userRole: 'Product Lead',
  defaultHourlyRate: 95,
  readinessWeights: { ...DEFAULT_READINESS_WEIGHTS },
};

export function loadProjects(): Project[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.projects);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as Project[];
  } catch {
    return null;
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(projects));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      readinessWeights: {
        ...DEFAULT_READINESS_WEIGHTS,
        ...(parsed.readinessWeights ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadActivity(): ActivityEntry[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.activity);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ActivityEntry[]) : null;
  } catch {
    return null;
  }
}

export function saveActivity(activity: ActivityEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.activity, JSON.stringify(activity.slice(0, 60)));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.activeProjectId);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string | null): void {
  try {
    if (id) localStorage.setItem(STORAGE_KEYS.activeProjectId, id);
    else localStorage.removeItem(STORAGE_KEYS.activeProjectId);
  } catch {
    // Ignore quota errors
  }
}

export function clearAllStorage(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore errors
  }
}

import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Project } from '../types/briefready';
import { Badge, BadgeTone } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ProjectModal } from '../components/projects/ProjectModal';
import { formatRelativeTime } from '../lib/utils';

const STATUS_TONE: Record<string, BadgeTone> = {
  Draft: 'neutral',
  'Needs Clarity': 'warning',
  'Awaiting Client': 'reference',
  'In Review': 'accent',
  'Ready to Start': 'success',
};

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    deleteProject,
    getReadiness,
    askConfirm,
    runBriefAnalysis,
  } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const readiness = getReadiness(p);
      const matchesStatus = statusFilter === 'All' || readiness.statusLabel === statusFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.projectType.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [projects, query, statusFilter, getReadiness]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#20242C]">
            My Projects
          </h1>
          <p className="mt-1 text-[14.5px] text-[#777F8D]">
            Select a project workspace to analyze briefs, clarify interpretations, or export final specs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#6258D9] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#5349C7] sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A0AE]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects or clients..."
            className="w-full rounded-lg border border-[#ECEEF2] bg-white py-2 pl-9 pr-3 text-[13.5px] text-[#20242C] placeholder:text-[#98A0AE] focus:border-[#6258D9] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Needs Clarity', 'Awaiting Client', 'In Review', 'Ready to Start', 'Draft'].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-[#F2F1FC] text-[#4E44C6]'
                    : 'text-[#777F8D] hover:bg-[#ECEEF2]/60 hover:text-[#20242C]'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching projects"
          description="Try clearing your search or create a new project to begin."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setStatusFilter('All');
              }}
              className="rounded-lg border border-[#ECEEF2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#ECEEF2] bg-white divide-y divide-[#ECEEF2]">
          {filtered.map((project) => {
            const readiness = getReadiness(project);
            const openQ = project.ambiguities.filter((a) => a.status !== 'resolved').length;
            const isSelected = project.id === activeProjectId;
            return (
              <div
                key={project.id}
                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FAFBFD] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        navigate('/analyzer');
                      }}
                      className="text-left text-[15px] font-semibold text-[#20242C] hover:text-[#6258D9]"
                    >
                      {project.name}
                    </button>
                    {isSelected && <Badge tone="accent">Active</Badge>}
                    {project.isDemo && (
                      <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10.5px] font-medium text-[#777F8D]">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#777F8D]">
                    {project.clientName} · {project.projectType}
                  </p>
                  <p className="mt-2 line-clamp-1 text-[12.5px] text-[#98A0AE]">
                    "{project.originalBrief}"
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[13px]">
                  <Badge tone={STATUS_TONE[readiness.statusLabel] ?? 'neutral'} dot>
                    {readiness.statusLabel}
                  </Badge>
                  <span className="tabular-nums font-medium text-[#20242C]">{readiness.score}%</span>
                  <span className="text-[#777F8D]">{openQ} open</span>
                  <span className="text-[12px] text-[#98A0AE]">
                    {formatRelativeTime(project.updatedAt)}
                  </span>

                  <div className="flex items-center gap-1 border-l border-[#ECEEF2] pl-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(project);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${project.name}`}
                      className="rounded-md p-1.5 text-[#777F8D] hover:bg-[#ECEEF2]/70 hover:text-[#20242C]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm({
                          title: `Delete "${project.name}"?`,
                          description:
                            'This permanently removes the project, its interpretations, clarification sessions, and evidence from local storage.',
                          confirmLabel: 'Delete project',
                          destructive: true,
                          onConfirm: () => deleteProject(project.id),
                        })
                      }
                      aria-label={`Delete ${project.name}`}
                      className="rounded-md p-1.5 text-[#777F8D] hover:bg-[#FDF2F3] hover:text-[#B23A48]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        navigate('/analyzer');
                      }}
                      className="ml-1 inline-flex items-center gap-1 rounded-lg bg-[#F2F1FC] px-3 py-1.5 text-[12.5px] font-medium text-[#4E44C6] hover:bg-[#E7E4FA]"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingProject={editing}
        onCreatedAndAnalyze={(project) => {
          setActiveProjectId(project.id);
          runBriefAnalysis(project.id);
          navigate('/analyzer');
        }}
      />
    </div>
  );
};

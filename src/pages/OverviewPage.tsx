import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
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

export const OverviewPage: React.FC = () => {
  const { projects, setActiveProjectId, getReadiness, activity, runBriefAnalysis } = useApp();
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);

  const summary = useMemo(() => {
    const activeCount = projects.length;
    const openAmbiguities = projects.reduce(
      (sum, p) => sum + p.ambiguities.filter((a) => a.status !== 'resolved').length,
      0
    );
    const confirmedReqs = projects.reduce(
      (sum, p) => sum + p.requirements.filter((r) => r.status === 'Confirmed').length,
      0
    );
    return { activeCount, openAmbiguities, confirmedReqs };
  }, [projects]);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#20242C]">
            Your projects, made clearer.
          </h1>
          <p className="text-[15px] text-[#777F8D]">
            Understand what’s agreed, what’s unclear, and what needs attention.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#6258D9] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#5349C7] sm:w-auto w-full"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          Create a project
        </button>
      </div>

      {/* Subtle inline summary strip (no heavy KPI cards) */}
      <div className="flex flex-wrap items-center gap-x-10 gap-y-4 border-y border-[#ECEEF2] py-4 text-[13.5px]">
        <div className="flex items-baseline gap-2.5">
          <span className="text-[20px] font-semibold tabular-nums text-[#20242C]">
            {summary.activeCount}
          </span>
          <span className="text-[#777F8D]">Active projects</span>
        </div>
        <div className="flex items-baseline gap-2.5">
          <span className="text-[20px] font-semibold tabular-nums text-[#20242C]">
            {summary.openAmbiguities}
          </span>
          <span className="text-[#777F8D]">Open ambiguities</span>
        </div>
        <div className="flex items-baseline gap-2.5">
          <span className="text-[20px] font-semibold tabular-nums text-[#20242C]">
            {summary.confirmedReqs}
          </span>
          <span className="text-[#777F8D]">Confirmed requirements</span>
        </div>
      </div>

      {/* Projects List */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-[#20242C]">Projects</h2>
          {projects.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="text-[13px] font-medium text-[#6258D9] hover:text-[#5349C7]"
            >
              View all
            </button>
          )}
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create a project and paste a client brief to uncover hidden interpretations before you build."
            action={
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#5349C7]"
              >
                <Plus className="h-4 w-4" />
                Create a project
              </button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#ECEEF2] bg-white divide-y divide-[#ECEEF2]">
            {projects.map((project) => {
              const readiness = getReadiness(project);
              const openQuestions = project.ambiguities.filter((a) => a.status !== 'resolved').length;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    setActiveProjectId(project.id);
                    navigate('/analyzer');
                  }}
                  className="group flex w-full flex-col gap-3 px-5 py-4 text-left transition-colors hover:bg-[#FAFBFD] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14.5px] font-semibold text-[#20242C] group-hover:text-[#4E44C6]">
                        {project.name}
                      </span>
                      {project.isDemo && (
                        <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10.5px] font-medium text-[#777F8D]">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#777F8D]">{project.clientName}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
                    <Badge tone={STATUS_TONE[readiness.statusLabel] ?? 'neutral'} dot>
                      {readiness.statusLabel}
                    </Badge>

                    <div className="flex items-center gap-2 min-w-[92px]">
                      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[#ECEEF2]">
                        <div
                          className="h-full rounded-full bg-[#6258D9]"
                          style={{ width: `${Math.max(4, readiness.score)}%` }}
                        />
                      </div>
                      <span className="tabular-nums font-medium text-[#20242C]">
                        {readiness.score}%
                      </span>
                    </div>

                    <span className="min-w-[92px] text-[#777F8D]">
                      {openQuestions} open {openQuestions === 1 ? 'question' : 'questions'}
                    </span>

                    <span className="min-w-[74px] text-right text-[12.5px] text-[#98A0AE]">
                      {formatRelativeTime(project.updatedAt)}
                    </span>

                    <ArrowRight className="hidden h-4 w-4 text-[#C5CBD6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#6258D9] sm:block" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Compact Recent Activity */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-semibold text-[#20242C]">Recent activity</h2>
        <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
          {activity.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-[13.5px] text-[#20242C]">
                  <span className="font-medium">{item.message}</span>
                  {item.projectName && (
                    <span className="text-[#777F8D]"> — {item.projectName}</span>
                  )}
                </p>
                {item.detail && (
                  <p className="mt-0.5 text-[12.5px] text-[#777F8D]">{item.detail}</p>
                )}
              </div>
              <span className="shrink-0 text-[12px] text-[#98A0AE]">
                {formatRelativeTime(item.timestamp)}
              </span>
            </div>
          ))}
          {activity.length === 0 && (
            <p className="py-5 text-[13px] text-[#98A0AE]">No activity recorded yet.</p>
          )}
        </div>
      </section>

      <ProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreatedAndAnalyze={(project) => {
          setActiveProjectId(project.id);
          runBriefAnalysis(project.id);
          navigate('/analyzer');
        }}
      />
    </div>
  );
};

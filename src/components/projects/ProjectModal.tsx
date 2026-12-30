import React, { useEffect, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Project } from '../../types/briefready';
import { SAMPLE_BRIEF_TEXT } from '../../lib/analysisEngine';

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  editingProject?: Project | null;
  onCreatedAndAnalyze?: (project: Project) => void;
}

const PROJECT_TYPES = [
  'Web Application',
  'E-commerce Web Application',
  'Marketing Website',
  'Mobile App',
  'Internal Tool / Portal',
  'SaaS Product',
  'Brand Redesign',
];

export const ProjectModal: React.FC<ProjectModalProps> = ({
  open,
  onClose,
  editingProject,
  onCreatedAndAnalyze,
}) => {
  const { createProject, updateProject, pushToast, settings } = useApp();

  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [projectType, setProjectType] = useState('Web Application');
  const [originalBrief, setOriginalBrief] = useState('');
  const [deadline, setDeadline] = useState('');
  const [budget, setBudget] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [error, setError] = useState('');
  const [createdProject, setCreatedProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setCreatedProject(null);
    if (editingProject) {
      setName(editingProject.name);
      setClientName(editingProject.clientName);
      setProjectType(editingProject.projectType);
      setOriginalBrief(editingProject.originalBrief);
      setDeadline(editingProject.deadline ?? '');
      setBudget(editingProject.budget ?? '');
      setHourlyRate(editingProject.hourlyRate ? String(editingProject.hourlyRate) : '');
    } else {
      setName('');
      setClientName('');
      setProjectType('Web Application');
      setOriginalBrief('');
      setDeadline('');
      setBudget('');
      setHourlyRate(settings.defaultHourlyRate ? String(settings.defaultHourlyRate) : '');
    }
  }, [open, editingProject, settings.defaultHourlyRate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a project name.');
      return;
    }
    if (!clientName.trim()) {
      setError('Please enter a client name.');
      return;
    }
    if (!originalBrief.trim()) {
      setError('Paste the original client request so BriefReady can analyze it.');
      return;
    }
    setError('');

    const parsedRate = hourlyRate.trim() ? Number(hourlyRate) : undefined;
    const safeRate = parsedRate && !Number.isNaN(parsedRate) && parsedRate > 0 ? parsedRate : undefined;

    if (editingProject) {
      updateProject(editingProject.id, {
        name: name.trim(),
        clientName: clientName.trim(),
        projectType,
        originalBrief: originalBrief.trim(),
        deadline: deadline.trim() || undefined,
        budget: budget.trim() || undefined,
        hourlyRate: safeRate,
      });
      pushToast('Project details updated');
      onClose();
      return;
    }

    const project = createProject({
      name,
      clientName,
      projectType,
      originalBrief,
      deadline,
      budget,
      hourlyRate: safeRate,
    });
    setCreatedProject(project);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#20242C]/25 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-fade-in flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#ECEEF2] bg-white shadow-[0_16px_44px_rgba(32,36,44,0.12)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ECEEF2] px-6 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#20242C]">
              {createdProject
                ? 'Project ready for analysis'
                : editingProject
                  ? 'Edit project'
                  : 'Create a project'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#777F8D]">
              {createdProject
                ? 'Your brief is saved locally. Run analysis to uncover ambiguities and fork options.'
                : 'Capture the original request verbatim before proposing any solutions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#98A0AE] hover:bg-[#F3F4F6] hover:text-[#20242C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdProject ? (
          <div className="p-6">
            <div className="rounded-lg border border-[#ECEEF2] bg-[#F8F9FB] p-4">
              <p className="text-[15px] font-semibold text-[#20242C]">{createdProject.name}</p>
              <p className="mt-0.5 text-[13px] text-[#777F8D]">
                {createdProject.clientName} · {createdProject.projectType}
              </p>
              <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-[#555D6B]">
                "{createdProject.originalBrief}"
              </p>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#ECEEF2] bg-white px-4 py-2 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreatedAndAnalyze?.(createdProject);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6258D9] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#5349C7]"
              >
                Analyse this brief
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
            {error && (
              <div className="rounded-lg border border-[#F1CDD1] bg-[#FDF2F3] px-3.5 py-2.5 text-[13px] text-[#B23A48]">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                  Project name <span className="text-[#B23A48]">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Meridian Storefront"
                  className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[14px] text-[#20242C] placeholder:text-[#98A0AE] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                  Client name <span className="text-[#B23A48]">*</span>
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g., Meridian Retail"
                  className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[14px] text-[#20242C] placeholder:text-[#98A0AE] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                Project type
              </label>
              <select
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[14px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
              >
                {PROJECT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[13px] font-medium text-[#20242C]">
                  Original client request <span className="text-[#B23A48]">*</span>
                </label>
                {!editingProject && (
                  <button
                    type="button"
                    onClick={() => setOriginalBrief(SAMPLE_BRIEF_TEXT)}
                    className="text-[12px] font-medium text-[#6258D9] hover:text-[#5349C7]"
                  >
                    Insert sample brief
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={originalBrief}
                onChange={(e) => setOriginalBrief(e.target.value)}
                placeholder="Paste the client's exact email, message, or discovery request..."
                className="w-full resize-y rounded-lg border border-[#ECEEF2] bg-white px-3 py-2.5 text-[14px] leading-relaxed text-[#20242C] placeholder:text-[#98A0AE] focus:border-[#6258D9] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 pt-1 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#777F8D]">
                  Target deadline (optional)
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#777F8D]">
                  Budget range (optional)
                </label>
                <input
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g., $12k–$18k"
                  className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] text-[#20242C] placeholder:text-[#98A0AE] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#777F8D]">
                  Hourly rate $ (optional)
                </label>
                <input
                  type="number"
                  min={1}
                  step={5}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder="e.g., 95"
                  className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] text-[#20242C] placeholder:text-[#98A0AE] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#ECEEF2] pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#ECEEF2] bg-white px-4 py-2 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#6258D9] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#5349C7]"
              >
                {editingProject ? 'Save changes' : 'Create project'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

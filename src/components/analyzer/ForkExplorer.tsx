import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { AmbiguityItem, ComplexityLevel, ForkOption } from '../../types/briefready';
import { useApp } from '../../context/AppContext';
import { Badge } from '../ui/Badge';
import { cn, complexityRank, formatCurrency } from '../../lib/utils';

interface ForkExplorerProps {
  projectId: string;
  ambiguity: AmbiguityItem;
  hourlyRate?: number;
  compact?: boolean;
}

export const ForkExplorer: React.FC<ForkExplorerProps> = ({
  projectId,
  ambiguity,
  hourlyRate,
  compact = false,
}) => {
  const { updateForkOption, addForkOption, removeForkOption, toggleForkForDiscussion } = useApp();

  const [expandedId, setExpandedId] = useState<string | null>(ambiguity.forks[0]?.id ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string]>(() => [
    ambiguity.forks[0]?.id ?? '',
    ambiguity.forks[1]?.id ?? ambiguity.forks[0]?.id ?? '',
  ]);
  const [addingOpen, setAddingOpen] = useState(false);

  // Add form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newHours, setNewHours] = useState(30);
  const [newComplexity, setNewComplexity] = useState<ComplexityLevel>('Medium');
  const [newDeliverables, setNewDeliverables] = useState('');

  // Keep compare IDs valid when options change
  const baseFork = useMemo(
    () => ambiguity.forks.find((f) => f.id === compareIds[0]) ?? ambiguity.forks[0] ?? null,
    [ambiguity.forks, compareIds]
  );
  const targetFork = useMemo(
    () =>
      ambiguity.forks.find((f) => f.id === compareIds[1]) ??
      ambiguity.forks[1] ??
      ambiguity.forks[0] ??
      null,
    [ambiguity.forks, compareIds]
  );

  const comparison = useMemo(() => {
    if (!baseFork || !targetFork || baseFork.id === targetFork.id) return null;
    const baseDelivSet = new Set(baseFork.deliverables.map((d) => d.toLowerCase()));
    const targetDelivSet = new Set(targetFork.deliverables.map((d) => d.toLowerCase()));
    const addedDeliverables = targetFork.deliverables.filter(
      (d) => !baseDelivSet.has(d.toLowerCase())
    );
    const removedDeliverables = baseFork.deliverables.filter(
      (d) => !targetDelivSet.has(d.toLowerCase())
    );
    const hoursDiff = targetFork.estimatedHours - baseFork.estimatedHours;
    const cDiff = complexityRank(targetFork.complexity) - complexityRank(baseFork.complexity);
    const complexityNote =
      cDiff === 0
        ? `Same (${targetFork.complexity})`
        : cDiff > 0
          ? `${baseFork.complexity} → ${targetFork.complexity} (higher)`
          : `${baseFork.complexity} → ${targetFork.complexity} (lower)`;
    const maxHours = Math.max(baseFork.estimatedHours, targetFork.estimatedHours, 1);

    return {
      addedDeliverables,
      removedDeliverables,
      hoursDiff,
      complexityNote,
      maxHours,
      costDiff: hourlyRate ? hoursDiff * hourlyRate : null,
      addedDependencies: targetFork.dependencies.filter(
        (d) => !baseFork.dependencies.some((bd) => bd.toLowerCase() === d.toLowerCase())
      ),
    };
  }, [baseFork, targetFork, hourlyRate]);

  const handleAddFork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addForkOption(projectId, ambiguity.id, {
      title: newTitle.trim(),
      description: newDesc.trim() || 'Custom editable planning interpretation.',
      deliverables: newDeliverables
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      exclusions: [],
      estimatedHours: Math.max(1, Number(newHours) || 1),
      complexity: newComplexity,
      dependencies: [],
      selectedForDiscussion: true,
    });
    setNewTitle('');
    setNewDesc('');
    setNewHours(30);
    setNewDeliverables('');
    setAddingOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Persistent non-assumption label */}
      <div className="flex items-start gap-2 rounded-lg bg-[#FDF6E9] px-3.5 py-2.5 text-[12.5px] text-[#7A4E0D]">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B97A1B]" />
        <p className="leading-snug">
          <span className="font-semibold">Possible interpretation — awaiting client confirmation.</span>{' '}
          Selecting an option prepares it for discussion; it never confirms a requirement.
        </p>
      </div>

      {/* Interpretation Options List */}
      <div className="divide-y divide-[#ECEEF2] rounded-xl border border-[#ECEEF2] bg-white">
        {ambiguity.forks.map((fork) => {
          const isExpanded = expandedId === fork.id;
          const isEditing = editingId === fork.id;
          return (
            <div key={fork.id} className="transition-colors">
              {/* Header row (progressive disclosure trigger) */}
              <div className="flex items-start justify-between gap-3 px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : fork.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6258D9]">
                      {fork.label}
                    </span>
                    <span className="text-[14px] font-semibold text-[#20242C]">{fork.title}</span>
                    {fork.selectedForDiscussion && (
                      <Badge tone="accent">For discussion</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#777F8D] line-clamp-2">
                    {fork.description}
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-[14px] font-semibold tabular-nums text-[#20242C]">
                      {fork.estimatedHours}h
                    </p>
                    <p className="text-[11px] text-[#98A0AE]">{fork.complexity}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : fork.id)}
                    aria-label={isExpanded ? 'Collapse option details' : 'Expand option details'}
                    className="rounded-md p-1 text-[#98A0AE] hover:bg-[#F3F4F6] hover:text-[#20242C]"
                  >
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded detail view */}
              {isExpanded && (
                <div className="border-t border-[#F3F4F6] bg-[#FAFBFD] px-4 py-4 space-y-4">
                  {isEditing ? (
                    <ForkInlineEditor
                      fork={fork}
                      onSave={(patch) => {
                        updateForkOption(projectId, ambiguity.id, fork.id, patch);
                        setEditingId(null);
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <>
                      <div className={cn('grid gap-4', compact ? 'grid-cols-1' : 'sm:grid-cols-2')}>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#98A0AE]">
                            Deliverables
                          </p>
                          <ul className="mt-1.5 space-y-1 text-[13px] text-[#39404D]">
                            {fork.deliverables.length > 0 ? (
                              fork.deliverables.map((d, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#6258D9]" />
                                  <span>{d}</span>
                                </li>
                              ))
                            ) : (
                              <li className="text-[#98A0AE]">None listed yet.</li>
                            )}
                          </ul>
                        </div>

                        <div className="space-y-3">
                          {fork.exclusions.length > 0 && (
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#98A0AE]">
                                Exclusions
                              </p>
                              <ul className="mt-1.5 space-y-1 text-[13px] text-[#777F8D]">
                                {fork.exclusions.map((ex, idx) => (
                                  <li key={idx}>– {ex}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {fork.dependencies.length > 0 && (
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#98A0AE]">
                                Dependencies
                              </p>
                              <ul className="mt-1.5 space-y-1 text-[13px] text-[#777F8D]">
                                {fork.dependencies.map((dep, idx) => (
                                  <li key={idx}>· {dep}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEEF2] pt-3">
                        <button
                          type="button"
                          onClick={() => toggleForkForDiscussion(projectId, ambiguity.id, fork.id)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors border',
                            fork.selectedForDiscussion
                              ? 'border-[#D9D6F7] bg-[#F2F1FC] text-[#4E44C6]'
                              : 'border-[#ECEEF2] bg-white text-[#20242C] hover:bg-[#F3F4F6]'
                          )}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {fork.selectedForDiscussion
                            ? 'Selected for client discussion'
                            : 'Select for client discussion'}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingId(fork.id)}
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#5C6472] hover:bg-[#ECEEF2]/60 hover:text-[#20242C]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {ambiguity.forks.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeForkOption(projectId, ambiguity.id, fork.id)}
                              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#B23A48] hover:bg-[#FDF2F3]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Option button / inline form */}
      {addingOpen ? (
        <form
          onSubmit={handleAddFork}
          className="space-y-3 rounded-xl border border-[#ECEEF2] bg-[#FAFBFD] p-4"
        >
          <p className="text-[13px] font-semibold text-[#20242C]">Add interpretation option</p>
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Option title (e.g., Headless storefront)"
            className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] focus:border-[#6258D9] focus:outline-none"
          />
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description of this approach..."
            className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-2 text-[13px] focus:border-[#6258D9] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">
                Estimated hours
              </label>
              <input
                type="number"
                min={1}
                value={newHours}
                onChange={(e) => setNewHours(Number(e.target.value))}
                className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">
                Complexity
              </label>
              <select
                value={newComplexity}
                onChange={(e) => setNewComplexity(e.target.value as ComplexityLevel)}
                className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">
              Deliverables (one per line)
            </label>
            <textarea
              rows={2}
              value={newDeliverables}
              onChange={(e) => setNewDeliverables(e.target.value)}
              placeholder="Custom API storefront&#10;Headless CMS connection"
              className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingOpen(false)}
              className="rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#20242C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#6258D9] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#5349C7]"
            >
              Add option
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAddingOpen(true)}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6258D9] hover:text-[#5349C7]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add interpretation option
        </button>
      )}

      {/* LIVE SCOPE IMPACT COMPARISON */}
      {ambiguity.forks.length >= 2 && baseFork && targetFork && (
        <div className="space-y-4 border-t border-[#ECEEF2] pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-[#20242C]">Live scope impact</h4>
            <span className="text-[11.5px] text-[#98A0AE]">
              Illustrative editable planning estimates
            </span>
          </div>

          {/* Selectors */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#98A0AE]">
                Baseline
              </label>
              <select
                value={baseFork.id}
                onChange={(e) => setCompareIds([e.target.value, targetFork.id])}
                className="w-full rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
              >
                {ambiguity.forks.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}: {f.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#98A0AE]">
                Compare to
              </label>
              <select
                value={targetFork.id}
                onChange={(e) => setCompareIds([baseFork.id, e.target.value])}
                className="w-full rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[12.5px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
              >
                {ambiguity.forks.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}: {f.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {comparison ? (
            <div className="space-y-4">
              {/* Simple horizontal bars */}
              <div className="space-y-2.5">
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="font-medium text-[#555D6B]">
                      {baseFork.label} · {baseFork.title}
                    </span>
                    <span className="tabular-nums font-semibold text-[#20242C]">
                      {baseFork.estimatedHours} hrs
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                    <div
                      className="h-full rounded-full bg-[#B9C0CC] transition-all duration-300"
                      style={{
                        width: `${Math.max(4, (baseFork.estimatedHours / comparison.maxHours) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="font-medium text-[#20242C]">
                      {targetFork.label} · {targetFork.title}
                    </span>
                    <span className="tabular-nums font-semibold text-[#6258D9]">
                      {targetFork.estimatedHours} hrs
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                    <div
                      className="h-full rounded-full bg-[#6258D9] transition-all duration-300"
                      style={{
                        width: `${Math.max(4, (targetFork.estimatedHours / comparison.maxHours) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Readable numeric summary row */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-[#F8F9FB] px-3.5 py-2.5 text-[13px]">
                <div>
                  <span className="text-[#777F8D]">Difference: </span>
                  <span
                    className={cn(
                      'font-semibold tabular-nums',
                      comparison.hoursDiff > 0
                        ? 'text-[#B23A48]'
                        : comparison.hoursDiff < 0
                          ? 'text-[#1F7A54]'
                          : 'text-[#20242C]'
                    )}
                  >
                    {comparison.hoursDiff > 0 ? `+${comparison.hoursDiff}` : comparison.hoursDiff}{' '}
                    estimated hours
                  </span>
                </div>
                <div>
                  <span className="text-[#777F8D]">Complexity: </span>
                  <span className="font-medium text-[#20242C]">{comparison.complexityNote}</span>
                </div>
                {comparison.costDiff !== null && hourlyRate && (
                  <div>
                    <span className="text-[#777F8D]">Illustrative delta (@ ${hourlyRate}/hr): </span>
                    <span className="font-medium tabular-nums text-[#20242C]">
                      {comparison.costDiff > 0 ? '+' : ''}
                      {formatCurrency(comparison.costDiff)}
                    </span>
                  </div>
                )}
              </div>

              {/* Deliverable & dependency delta */}
              {(comparison.addedDeliverables.length > 0 ||
                comparison.removedDeliverables.length > 0 ||
                comparison.addedDependencies.length > 0) && (
                <div className="grid gap-3 sm:grid-cols-2 text-[12.5px]">
                  {comparison.addedDeliverables.length > 0 && (
                    <div>
                      <p className="font-medium text-[#1F7A54] mb-1">
                        Additional deliverables ({comparison.addedDeliverables.length})
                      </p>
                      <ul className="space-y-0.5 text-[#555D6B]">
                        {comparison.addedDeliverables.slice(0, 4).map((d, i) => (
                          <li key={i}>+ {d}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {comparison.removedDeliverables.length > 0 && (
                    <div>
                      <p className="font-medium text-[#777F8D] mb-1">
                        Removed from baseline ({comparison.removedDeliverables.length})
                      </p>
                      <ul className="space-y-0.5 text-[#777F8D]">
                        {comparison.removedDeliverables.slice(0, 4).map((d, i) => (
                          <li key={i}>– {d}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-[12.5px] text-[#777F8D]">
              Select two different options above to compare estimated effort and deliverable changes.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface ForkInlineEditorProps {
  fork: ForkOption;
  onSave: (patch: Partial<ForkOption>) => void;
  onCancel: () => void;
}

const ForkInlineEditor: React.FC<ForkInlineEditorProps> = ({ fork, onSave, onCancel }) => {
  const [title, setTitle] = useState(fork.title);
  const [description, setDescription] = useState(fork.description);
  const [estimatedHours, setEstimatedHours] = useState(fork.estimatedHours);
  const [complexity, setComplexity] = useState<ComplexityLevel>(fork.complexity);
  const [deliverables, setDeliverables] = useState(fork.deliverables.join('\n'));
  const [exclusions, setExclusions] = useState(fork.exclusions.join('\n'));

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
        />
      </div>
      <div>
        <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">Description</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">
            Estimated hours
          </label>
          <input
            type="number"
            min={1}
            value={estimatedHours}
            onChange={(e) => setEstimatedHours(Number(e.target.value))}
            className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">Complexity</label>
          <select
            value={complexity}
            onChange={(e) => setComplexity(e.target.value as ComplexityLevel)}
            className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[13px] focus:border-[#6258D9] focus:outline-none"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">
          Deliverables (one per line)
        </label>
        <textarea
          rows={3}
          value={deliverables}
          onChange={(e) => setDeliverables(e.target.value)}
          className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] focus:border-[#6258D9] focus:outline-none"
        />
      </div>
      <div>
        <label className="mb-1 block text-[11.5px] font-medium text-[#777F8D]">
          Exclusions (one per line)
        </label>
        <textarea
          rows={2}
          value={exclusions}
          onChange={(e) => setExclusions(e.target.value)}
          className="w-full rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] focus:border-[#6258D9] focus:outline-none"
        />
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#ECEEF2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#20242C]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() =>
            onSave({
              title: title.trim() || fork.title,
              description: description.trim(),
              estimatedHours: Math.max(1, Number(estimatedHours) || 1),
              complexity,
              deliverables: deliverables
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
              exclusions: exclusions
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
          className="rounded-lg bg-[#6258D9] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#5349C7]"
        >
          Save estimate
        </button>
      </div>
    </div>
  );
};

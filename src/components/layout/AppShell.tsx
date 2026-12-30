import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  FileCheck2,
  FileSearch,
  FolderKanban,
  LayoutGrid,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Logo } from '../ui/Logo';
import { ProjectModal } from '../projects/ProjectModal';
import { SlideOver } from '../ui/SlideOver';
import { cn, formatRelativeTime, getInitials } from '../../lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutGrid, exact: true },
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/analyzer', label: 'Brief Analyzer', icon: FileSearch },
  { to: '/clarification', label: 'Clarification', icon: MessageSquareText },
  { to: '/final-brief', label: 'Final Brief', icon: FileCheck2 },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    settings,
    updateSettings,
    activity,
    resetDemoData,
    askConfirm,
    pushToast,
    runBriefAnalysis,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Close popovers on route change
  useEffect(() => {
    setMobileNavOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  // Global Cmd/Ctrl+K shortcut for quick search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentNav = useMemo(() => {
    const match = NAV_ITEMS.find((item) =>
      item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to)
    );
    return match?.label ?? 'Overview';
  }, [location.pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects.slice(0, 5);
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.originalBrief.toLowerCase().includes(q) ||
        p.ambiguities.some((a) => a.phrase.toLowerCase().includes(q))
    );
  }, [projects, searchQuery]);

  const pendingReviewsCount = useMemo(() => {
    return projects.reduce(
      (sum, p) =>
        sum +
        p.sessions.reduce(
          (sSum, s) => sSum + s.answers.filter((a) => a.reviewStatus === 'pending').length,
          0
        ),
      0
    );
  }, [projects]);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileNavOpen((v) => !v);
    } else {
      setCollapsed((v) => !v);
    }
  };

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex flex-col gap-0.5 px-2.5" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const showBadge = item.to === '/clarification' && pendingReviewsCount > 0;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.exact}
            title={collapsed && !isMobile ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors',
                isActive
                  ? 'bg-[#F2F1FC] text-[#4E44C6]'
                  : 'text-[#5C6472] hover:bg-[#F3F4F6] hover:text-[#20242C]',
                collapsed && !isMobile && 'justify-center px-2'
              )
            }
          >
            <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.8} />
            {(!collapsed || isMobile) && <span className="truncate flex-1">{item.label}</span>}
            {(!collapsed || isMobile) && showBadge && (
              <span className="rounded-full bg-[#6258D9] px-1.5 py-0.5 text-[11px] font-medium leading-none text-white">
                {pendingReviewsCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-[#20242C]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-[#ECEEF2] bg-white transition-[width] duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[64px]' : 'w-[228px]'
        )}
      >
        <div
          className={cn(
            'flex h-[56px] items-center border-b border-[#ECEEF2] px-4',
            collapsed && 'justify-center px-0'
          )}
        >
          <NavLink to="/" aria-label="BriefReady Home">
            <Logo collapsed={collapsed} />
          </NavLink>
        </div>

        <div className="flex-1 overflow-y-auto py-4">{renderNavLinks(false)}</div>

        <div className="border-t border-[#ECEEF2] p-3">
          {!collapsed && (
            <div className="mb-2 px-2">
              <p className="truncate text-[11px] font-medium uppercase tracking-wider text-[#98A0AE]">
                Workspace
              </p>
              <p className="truncate text-[13px] font-medium text-[#20242C]">
                {settings.workspaceName}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#5C6472] hover:bg-[#F3F4F6] hover:text-[#20242C]',
              collapsed && 'justify-center px-2'
            )}
            title="Workspace settings"
          >
            <Settings className="h-[16px] w-[16px] shrink-0" strokeWidth={1.8} />
            {!collapsed && <span>Settings</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-[75] flex lg:hidden bg-[#20242C]/25"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="flex h-full w-[260px] flex-col bg-white border-r border-[#ECEEF2]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-[56px] items-center justify-between border-b border-[#ECEEF2] px-4">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="rounded-md p-1.5 text-[#777F8D] hover:bg-[#F3F4F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">{renderNavLinks(true)}</div>
            <div className="border-t border-[#ECEEF2] p-3">
              <div className="mb-2 px-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#98A0AE]">
                  Workspace
                </p>
                <p className="text-[13px] font-medium text-[#20242C]">{settings.workspaceName}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setSettingsOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#5C6472] hover:bg-[#F3F4F6]"
              >
                <Settings className="h-[16px] w-[16px]" strokeWidth={1.8} />
                <span>Settings</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Header */}
        <header className="sticky top-0 z-40 flex h-[56px] items-center justify-between gap-3 border-b border-[#ECEEF2] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleSidebar}
              aria-label="Toggle sidebar"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#5C6472] hover:bg-[#F3F4F6] hover:text-[#20242C]"
            >
              <Menu className="h-4 w-4 lg:hidden" />
              {collapsed ? (
                <PanelLeftOpen className="hidden h-4 w-4 lg:block" />
              ) : (
                <PanelLeftClose className="hidden h-4 w-4 lg:block" />
              )}
            </button>

            <div className="flex min-w-0 items-center gap-2 text-[13.5px]">
              <span className="font-medium text-[#20242C] truncate">{currentNav}</span>
              {activeProject &&
                location.pathname !== '/' &&
                location.pathname !== '/projects' && (
                  <>
                    <span className="text-[#C7CDD7]">/</span>
                    <button
                      type="button"
                      onClick={() => navigate('/projects')}
                      className="truncate max-w-[160px] sm:max-w-[260px] text-[#777F8D] hover:text-[#20242C]"
                      title={activeProject.name}
                    >
                      {activeProject.name}
                    </button>
                  </>
                )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(true);
              }}
              aria-label="Search projects"
              className="flex h-8 items-center gap-2 rounded-lg border border-[#ECEEF2] bg-[#F8F9FB] px-2.5 text-[13px] text-[#777F8D] hover:border-[#DDE1E7] hover:text-[#20242C]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#98A0AE] border border-[#ECEEF2] md:inline">
                ⌘K
              </kbd>
            </button>

            {/* Notifications popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[#5C6472] hover:bg-[#F3F4F6] hover:text-[#20242C]"
              >
                <Bell className="h-[16px] w-[16px]" strokeWidth={1.8} />
                {pendingReviewsCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#6258D9]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-10 z-50 w-[300px] sm:w-[340px] rounded-xl border border-[#ECEEF2] bg-white p-3 shadow-[0_12px_32px_rgba(32,36,44,0.1)]">
                    <div className="mb-2 flex items-center justify-between px-1.5">
                      <span className="text-[13px] font-semibold text-[#20242C]">
                        Recent updates
                      </span>
                      {pendingReviewsCount > 0 && (
                        <span className="text-[12px] text-[#6258D9] font-medium">
                          {pendingReviewsCount} to review
                        </span>
                      )}
                    </div>
                    <div className="max-h-[280px] divide-y divide-[#F3F4F6] overflow-y-auto">
                      {activity.slice(0, 6).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.projectId) {
                              setActiveProjectId(item.projectId);
                              navigate(item.type === 'clarify' ? '/clarification' : '/analyzer');
                            }
                            setNotifOpen(false);
                          }}
                          className="block w-full px-1.5 py-2.5 text-left hover:bg-[#F8F9FB] rounded-md"
                        >
                          <p className="text-[13px] font-medium text-[#20242C] leading-snug">
                            {item.message}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#777F8D]">
                            {item.projectName ? `${item.projectName} · ` : ''}
                            {formatRelativeTime(item.timestamp)}
                          </p>
                        </button>
                      ))}
                      {activity.length === 0 && (
                        <p className="px-2 py-6 text-center text-[13px] text-[#98A0AE]">
                          No recent activity.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#6258D9] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#5349C7]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span className="hidden sm:inline">New Project</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Profile and settings"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F1FC] text-[12px] font-semibold text-[#4E44C6] border border-[#E3E0F9]"
              title={`${settings.userName} · ${settings.userRole}`}
            >
              {getInitials(settings.userName)}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-7 sm:px-8 sm:py-9">
          {children}
        </main>
      </div>

      {/* Create Project Modal */}
      <ProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreatedAndAnalyze={(project) => {
          setActiveProjectId(project.id);
          runBriefAnalysis(project.id);
          navigate('/analyzer');
        }}
      />

      {/* Quick Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-start justify-center bg-[#20242C]/20 pt-[12vh] px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="animate-fade-in w-full max-w-lg overflow-hidden rounded-xl border border-[#ECEEF2] bg-white shadow-[0_16px_44px_rgba(32,36,44,0.14)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[#ECEEF2] px-4 py-3">
              <Search className="h-4 w-4 text-[#98A0AE]" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, clients, or flagged phrases..."
                className="flex-1 bg-transparent text-[14px] text-[#20242C] placeholder:text-[#98A0AE] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-[11px] font-medium text-[#98A0AE] rounded border border-[#ECEEF2] px-1.5 py-0.5"
              >
                ESC
              </button>
            </div>
            <div className="max-h-[320px] overflow-y-auto p-2">
              {searchResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActiveProjectId(p.id);
                    setSearchOpen(false);
                    navigate('/analyzer');
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left hover:bg-[#F8F9FB]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-[#20242C]">{p.name}</p>
                    <p className="truncate text-[12px] text-[#777F8D]">
                      {p.clientName} · {p.ambiguities.length} flagged phrases
                    </p>
                  </div>
                  <span className="ml-3 text-[12px] font-medium text-[#6258D9]">Open</span>
                </button>
              ))}
              {searchResults.length === 0 && (
                <p className="px-3 py-8 text-center text-[13px] text-[#98A0AE]">
                  No matching projects found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Workspace Settings Drawer */}
      <SlideOver
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Workspace settings"
        subtitle="Local-first prototype stored in your browser."
        widthClass="md:max-w-[440px]"
      >
        <div className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                Workspace name
              </label>
              <input
                type="text"
                value={settings.workspaceName}
                onChange={(e) => updateSettings({ workspaceName: e.target.value })}
                className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[14px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                  Your name
                </label>
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) => updateSettings({ userName: e.target.value })}
                  className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[14px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                  Role
                </label>
                <input
                  type="text"
                  value={settings.userRole}
                  onChange={(e) => updateSettings({ userRole: e.target.value })}
                  className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[14px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#20242C]">
                Default planning hourly rate ($)
              </label>
              <input
                type="number"
                min={1}
                value={settings.defaultHourlyRate ?? ''}
                onChange={(e) =>
                  updateSettings({
                    defaultHourlyRate: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                placeholder="Used only for illustrative cost diffs"
                className="w-full rounded-lg border border-[#ECEEF2] px-3 py-2 text-[14px] text-[#20242C] focus:border-[#6258D9] focus:outline-none"
              />
              <p className="mt-1 text-[12px] text-[#777F8D]">
                Never creates client quotes or budgets automatically.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#ECEEF2] bg-[#F8F9FB] p-4">
            <h3 className="text-[13px] font-semibold text-[#20242C]">Local-first data notice</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[#777F8D]">
              All projects, forks, clarifications, and approvals persist locally in your browser’s
              LocalStorage. No external accounts or API keys are required.
            </p>
          </div>

          <div className="border-t border-[#ECEEF2] pt-5">
            <h3 className="text-[13px] font-semibold text-[#20242C]">Demonstration data</h3>
            <p className="mt-1 text-[13px] text-[#777F8D]">
              Restore NovaCart and Harbor Clinic to their original starting state.
            </p>
            <button
              type="button"
              onClick={() => {
                askConfirm({
                  title: 'Reset demonstration data?',
                  description:
                    'This clears local changes and restores the original NovaCart and Harbor Clinic demo projects.',
                  confirmLabel: 'Reset Demo',
                  destructive: true,
                  onConfirm: () => {
                    resetDemoData();
                    setSettingsOpen(false);
                    navigate('/');
                  },
                });
              }}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#ECEEF2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#20242C] hover:bg-[#F8F9FB]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
            <button
              type="button"
              onClick={() => {
                pushToast('Settings saved locally');
                setSettingsOpen(false);
              }}
              className="ml-2 inline-flex items-center rounded-lg bg-[#6258D9] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#5349C7]"
            >
              Done
            </button>
          </div>
        </div>
      </SlideOver>
    </div>
  );
};

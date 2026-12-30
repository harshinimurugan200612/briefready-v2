import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { OverviewPage } from './pages/OverviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { ClarificationPage } from './pages/ClarificationPage';
import { FinalBriefPage } from './pages/FinalBriefPage';
import { ClientPortalPage } from './pages/ClientPortalPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          {/* Standalone minimal client-facing portal (no internal sidebar) */}
          <Route path="/clarify/:sessionId" element={<ClientPortalPage />} />

          {/* Internal application shell */}
          <Route
            path="/*"
            element={
              <AppShell>
                <Routes>
                  <Route path="/" element={<OverviewPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/analyzer" element={<AnalyzerPage />} />
                  <Route path="/clarification" element={<ClarificationPage />} />
                  <Route path="/final-brief" element={<FinalBriefPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppShell>
            }
          />
        </Routes>
        <ToastContainer />
        <ConfirmDialog />
      </HashRouter>
    </AppProvider>
  );
};

export default App;

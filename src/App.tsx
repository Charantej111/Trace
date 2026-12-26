import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProjectOverviewPage } from '@/pages/ProjectOverviewPage';
import { ProjectSourcesPage } from '@/pages/ProjectSourcesPage';
import { ProjectDiscoveryPage } from '@/pages/ProjectDiscoveryPage';
import { ProjectCollectionJobsPage } from '@/pages/ProjectCollectionJobsPage';
import { ProjectImportsPage } from '@/pages/ProjectImportsPage';
import { ProjectReviewsPage } from '@/pages/ProjectReviewsPage';
import { ProjectAnalysisPage } from '@/pages/ProjectAnalysisPage';
import { ProjectExportsPage } from '@/pages/ProjectExportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AuthPage } from '@/pages/AuthPage';

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/project/overview" element={<ProjectOverviewPage />} />
        <Route path="/project/sources" element={<ProjectSourcesPage />} />
        <Route path="/project/discovery" element={<ProjectDiscoveryPage />} />
        <Route path="/project/jobs" element={<ProjectCollectionJobsPage />} />
        <Route path="/project/imports" element={<ProjectImportsPage />} />
        <Route path="/project/reviews" element={<ProjectReviewsPage />} />
        <Route path="/project/analysis" element={<ProjectAnalysisPage />} />
        <Route path="/project/exports" element={<ProjectExportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default App;

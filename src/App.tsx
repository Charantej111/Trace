import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';

const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const ProjectOverviewPage = lazy(() => import('@/pages/ProjectOverviewPage').then((m) => ({ default: m.ProjectOverviewPage })));
const ProjectSourcesPage = lazy(() => import('@/pages/ProjectSourcesPage').then((m) => ({ default: m.ProjectSourcesPage })));
const ProjectDiscoveryPage = lazy(() => import('@/pages/ProjectDiscoveryPage').then((m) => ({ default: m.ProjectDiscoveryPage })));
const ProjectCollectionJobsPage = lazy(() => import('@/pages/ProjectCollectionJobsPage').then((m) => ({ default: m.ProjectCollectionJobsPage })));
const ProjectImportsPage = lazy(() => import('@/pages/ProjectImportsPage').then((m) => ({ default: m.ProjectImportsPage })));
const ProjectReviewsPage = lazy(() => import('@/pages/ProjectReviewsPage').then((m) => ({ default: m.ProjectReviewsPage })));
const ProjectAnalysisPage = lazy(() => import('@/pages/ProjectAnalysisPage').then((m) => ({ default: m.ProjectAnalysisPage })));
const ProjectExportsPage = lazy(() => import('@/pages/ProjectExportsPage').then((m) => ({ default: m.ProjectExportsPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));

function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 h-56 rounded-[26px] skeleton-shimmer" />
        <div className="h-56 rounded-[26px] skeleton-shimmer" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="h-36 rounded-[26px] skeleton-shimmer" />
        <div className="h-36 rounded-[26px] skeleton-shimmer" />
        <div className="h-36 rounded-[26px] skeleton-shimmer" />
      </div>
    </div>
  );
}

export function App() {
  return (
    <AppShell>
      <Suspense fallback={<PageSkeleton />}>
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
      </Suspense>
    </AppShell>
  );
}

export default App;

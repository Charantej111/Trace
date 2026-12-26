import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useReviewLens } from '@/lib/reviewlens-store';

const PROJECT_TABS = [
  { label: 'Overview', href: '/project/overview' },
  { label: 'Dataset', href: '/project/reviews' },
  { label: 'Analysis', href: '/project/analysis' },
  { label: 'Sources', href: '/project/sources' },
  { label: 'Import', href: '/project/imports' },
  { label: 'Jobs', href: '/project/jobs' },
  { label: 'Export', href: '/project/exports' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { activeProject } = useReviewLens();
  const showProjectTabs = Boolean(activeProject && pathname.startsWith('/project/'));

  return (
    <div className="relative flex h-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Subtle tactile paper grain */}
      <div className="trace-grain" aria-hidden="true" />

      {/* Solid Crisp Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        {showProjectTabs && (
          <div className="px-6 md:px-10 border-b border-[var(--border-default)] flex items-center gap-6 overflow-x-auto shrink-0 bg-[var(--bg-canvas)]">
            {PROJECT_TABS.map((tab) => {
              const isActive = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  to={tab.href}
                  className={`py-3 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                    isActive
                      ? 'border-[var(--accent)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-6 md:px-10 py-8">
          <div key={pathname} className="max-w-5xl mx-auto space-y-8 trace-page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

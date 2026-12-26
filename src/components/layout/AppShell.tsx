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
    <div className="relative flex h-screen overflow-hidden p-0 md:p-4 gap-0 md:gap-4">
      {/* Subtle tactile grain texture */}
      <div className="trace-grain" aria-hidden="true" />

      {/* Floating Frosted Sidebar */}
      <Sidebar />

      {/* Main Frosted Glass Frame */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 overflow-hidden glass-shell md:rounded-[30px]">
        <Header />

        {showProjectTabs && (
          <div className="px-5 md:px-8 pt-3 pb-1 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {PROJECT_TABS.map((tab) => {
              const isActive = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  to={tab.href}
                  className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
                    isActive ? 'trace-pill-active' : 'trace-pill'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-5 md:px-8 pb-8 pt-5">
          <div key={pathname} className="max-w-6xl mx-auto space-y-6 trace-page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

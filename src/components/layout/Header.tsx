import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, ArrowUpRight } from 'lucide-react';
import { useTheme } from '@/lib/theme-context';
import { useReviewLens } from '@/lib/reviewlens-store';

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { activeProject, activeReviews, activeAnalysisReport } = useReviewLens();
  const { pathname } = useLocation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getPageLabel = () => {
    if (pathname === '/') return 'Research';
    if (pathname.startsWith('/projects')) return 'Projects';
    if (pathname.startsWith('/project/overview')) return 'Overview';
    if (pathname.startsWith('/project/sources')) return 'Sources';
    if (pathname.startsWith('/project/discovery')) return 'Discovery';
    if (pathname.startsWith('/project/jobs')) return 'Jobs';
    if (pathname.startsWith('/project/imports')) return 'Import';
    if (pathname.startsWith('/project/reviews')) return 'Dataset';
    if (pathname.startsWith('/project/analysis')) return 'Analysis';
    if (pathname.startsWith('/project/exports')) return 'Export';
    if (pathname.startsWith('/settings')) return 'Settings';
    if (pathname.startsWith('/auth')) return 'Account';
    return 'Trace';
  };

  const statusText = !activeProject
    ? null
    : activeAnalysisReport
    ? 'Report Ready'
    : activeReviews.length > 0
    ? `${activeReviews.length} Records`
    : 'Ready';

  return (
    <header className="h-14 px-6 md:px-10 border-b border-[var(--border-default)] bg-[var(--bg-canvas)] flex items-center justify-between shrink-0 text-xs select-none">
      <div className="flex items-center gap-2 min-w-0">
        {activeProject && pathname.startsWith('/project/') ? (
          <>
            <Link
              to="/project/overview"
              className="text-[#8A867C] hover:text-[#171614] dark:hover:text-white truncate max-w-[180px]"
            >
              {activeProject.businessName}
            </Link>
            <span className="text-[#C7C3B8] dark:text-[#3A3834]">/</span>
          </>
        ) : null}
        <span className="font-semibold text-[#171614] dark:text-[#F2F0EC] truncate">
          {getPageLabel()}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {statusText && (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFEDE6] dark:bg-[#1E1D1A] border border-[#E2DFD6] dark:border-[#2D2B27] text-[11px] font-medium text-[#5C5952] dark:text-[#C8C4BA]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            {statusText}
          </span>
        )}

        <button
          onClick={toggleTheme}
          title={mounted ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode` : 'Toggle theme'}
          className="w-8 h-8 rounded-full border border-[#E2DFD6] dark:border-[#2D2B27] bg-white dark:bg-[#181816] flex items-center justify-center text-[#5C5952] dark:text-[#C8C4BA] hover:border-[#C7C3B8] transition-colors"
        >
          {mounted && theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </button>

        {activeProject ? (
          <Link to="/project/exports" className="trace-btn-teal inline-flex items-center gap-1 px-3.5 py-1.5 text-xs">
            Export
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <Link to="/projects" className="trace-btn-teal inline-flex items-center gap-1 px-3.5 py-1.5 text-xs">
            Projects
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </header>
  );
}

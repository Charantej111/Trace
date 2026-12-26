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
    ? `${activeReviews.length} Records Ready`
    : 'Ready to Research';

  return (
    <header className="h-16 px-5 md:px-8 flex items-center justify-between shrink-0 text-xs select-none border-b border-white/50 dark:border-white/5">
      <div className="flex items-center gap-2 min-w-0">
        <Link to="/" className="font-bold text-[15px] text-slate-900 dark:text-white tracking-tight">
          Trace
        </Link>
        <span className="text-slate-400/70">/</span>
        {activeProject && pathname.startsWith('/project/') && (
          <>
            <Link
              to="/project/overview"
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white truncate max-w-[160px] transition-colors"
            >
              {activeProject.businessName}
            </Link>
            <span className="text-slate-400/70">/</span>
          </>
        )}
        <span className="font-medium text-slate-600 dark:text-slate-300 truncate">
          {getPageLabel()}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {statusText && (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/12 backdrop-blur-md text-[11px] font-medium text-slate-700 dark:text-slate-200 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
            {statusText}
          </span>
        )}

        <button
          onClick={toggleTheme}
          title={mounted ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode` : 'Toggle theme'}
          className="w-9 h-9 rounded-full bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/12 backdrop-blur-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/20 transition-all shadow-xs"
        >
          {mounted && theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-300" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {activeProject ? (
          <Link to="/project/exports" className="apple-btn-blue inline-flex items-center gap-1.5 px-4 py-2 text-xs">
            Export
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <Link to="/projects" className="trace-btn-teal inline-flex items-center gap-1.5 px-4 py-2 text-xs">
            Projects
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </header>
  );
}

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/lib/theme-context';
import { useReviewLens } from '@/lib/reviewlens-store';

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { activeProject } = useReviewLens();
  const { pathname } = useLocation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getPageTitle = () => {
    if (pathname === '/') return 'Dashboard';
    if (pathname.startsWith('/projects')) return 'Research Projects';
    if (pathname.startsWith('/project/overview')) return 'Project Overview';
    if (pathname.startsWith('/project/sources')) return 'Sources';
    if (pathname.startsWith('/project/discovery')) return 'Source Discovery';
    if (pathname.startsWith('/project/jobs')) return 'Collection Jobs';
    if (pathname.startsWith('/project/imports')) return 'Import Center';
    if (pathname.startsWith('/project/reviews')) return 'Review Explorer';
    if (pathname.startsWith('/project/analysis')) return 'AI Analysis (Optional)';
    if (pathname.startsWith('/project/exports')) return 'Export Center';
    if (pathname.startsWith('/settings')) return 'Settings';
    return 'ReviewLens';
  };

  return (
    <header className="h-12 border-b border-slate-200 dark:border-white/8 bg-white/90 dark:bg-[#0E1013]/90 backdrop-blur-md text-slate-900 dark:text-[#EDEDED] px-6 flex items-center justify-between sticky top-0 z-30 text-xs select-none">
      <div className="flex items-center gap-2 min-w-0">
        {pathname.startsWith('/project/') && activeProject && (
          <>
            <span className="text-slate-400 truncate max-w-[180px]">{activeProject.name}</span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
          </>
        )}
        <span className="font-semibold text-slate-900 dark:text-white tracking-tight truncate">
          {getPageTitle()}
        </span>
      </div>

      <button
        onClick={toggleTheme}
        title={mounted ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode` : 'Toggle theme'}
        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
      >
        {mounted && theme === 'dark' ? (
          <Sun className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-slate-600" />
        )}
      </button>
    </header>
  );
}

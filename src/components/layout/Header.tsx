import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, ArrowRight } from 'lucide-react';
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
    if (pathname.startsWith('/project/overview')) return 'Overview';
    if (pathname.startsWith('/project/sources')) return 'Sources';
    if (pathname.startsWith('/project/discovery')) return 'Discovery';
    if (pathname.startsWith('/project/jobs')) return 'Collection Jobs';
    if (pathname.startsWith('/project/imports')) return 'Import Center';
    if (pathname.startsWith('/project/reviews')) return 'Reviews';
    if (pathname.startsWith('/project/analysis')) return 'AI Analysis';
    if (pathname.startsWith('/project/exports')) return 'Exports';
    if (pathname.startsWith('/settings')) return 'Settings';
    if (pathname.startsWith('/auth')) return 'Account';
    return 'Trace';
  };

  return (
    <header className="h-16 px-5 md:px-8 flex items-center justify-between border-b border-[#E7E9E1] dark:border-white/8 shrink-0 text-xs select-none">
      {/* Left Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[#7C8274] dark:text-[#8E9684] font-medium">Trace App</span>
        <span className="text-[#B5BAA9] dark:text-[#565E4E]">→</span>
        {pathname.startsWith('/project/') && activeProject && (
          <>
            <span className="text-[#7C8274] dark:text-[#8E9684] truncate max-w-[160px]">
              {activeProject.name}
            </span>
            <span className="text-[#B5BAA9] dark:text-[#565E4E]">→</span>
          </>
        )}
        <span className="font-semibold text-[#1C2217] dark:text-white truncate">
          {getPageTitle()}
        </span>
      </div>

      {/* Right Controls + Signature Lime CTA */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          title={mounted ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode` : 'Toggle theme'}
          className="p-2 rounded-full text-[#6E7466] hover:text-[#1C2217] dark:text-[#9CA393] dark:hover:text-white hover:bg-[#EAECE5] dark:hover:bg-white/10 transition-colors"
        >
          {mounted && theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#CBE878]" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        <Link
          to={activeProject ? '/project/imports' : '/projects'}
          className="trace-btn-lime inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 text-xs shadow-xs"
        >
          <span>{activeProject ? 'Import your data' : 'Start with a project'}</span>
          <span className="w-6 h-6 rounded-full bg-white text-[#1C2217] flex items-center justify-center">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>
    </header>
  );
}

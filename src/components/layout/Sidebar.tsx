import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Search,
  FolderKanban,
  MessageSquareText,
  Sparkles,
  Globe,
  Download,
  Settings,
} from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

export function Sidebar() {
  const { pathname } = useLocation();
  const { activeProject } = useReviewLens();

  const mainItems = [
    { name: 'Research', href: '/', icon: Search },
    { name: 'Projects', href: '/projects', icon: FolderKanban },
    ...(activeProject
      ? [
          { name: 'Dataset', href: '/project/reviews', icon: MessageSquareText },
          { name: 'Analysis', href: '/project/analysis', icon: Sparkles },
          { name: 'Sources', href: '/project/sources', icon: Globe },
          { name: 'Export', href: '/project/exports', icon: Download },
        ]
      : []),
  ];

  return (
    <aside className="hidden md:flex w-[74px] glass-shell rounded-[30px] flex-col items-center justify-between py-5 shrink-0 h-full select-none relative z-30 overflow-visible">
      <Link
        to="/"
        title="Trace"
        className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 border border-white/85 dark:border-white/12 flex items-center justify-center p-2 shadow-sm hover:scale-105 transition-transform"
      >
        <img src="/trace logo.png" alt="Trace" className="w-full h-full object-contain" />
      </Link>

      <nav className="flex flex-col items-center gap-2.5">
        {mainItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href ||
                (item.href === '/project/sources' &&
                  (pathname.startsWith('/project/discovery') ||
                    pathname.startsWith('/project/jobs') ||
                    pathname.startsWith('/project/imports'))) ||
                (item.href === '/projects' && pathname.startsWith('/project/overview'));

          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.href}
              title={item.name}
              aria-label={item.name}
              className={`group relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
                isActive
                  ? 'bg-[#0B1220] text-white dark:bg-white dark:text-[#0B1220] shadow-[0_8px_20px_-6px_rgba(15,23,42,0.45)] scale-[1.03]'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-white/75 dark:hover:bg-white/12 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all absolute left-[58px] px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-lg whitespace-nowrap z-50">
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      <Link
        to="/settings"
        title="Settings"
        aria-label="Settings"
        className={`group relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
          pathname.startsWith('/settings')
            ? 'bg-[#0B1220] text-white dark:bg-white dark:text-[#0B1220] shadow-md'
            : 'text-slate-500 dark:text-slate-400 hover:bg-white/75 dark:hover:bg-white/12 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <Settings className="w-[18px] h-[18px]" strokeWidth={1.75} />
        <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all absolute left-[58px] px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-lg whitespace-nowrap z-50">
          Settings
        </span>
      </Link>
    </aside>
  );
}

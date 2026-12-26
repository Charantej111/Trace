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
    <aside className="hidden md:flex w-[216px] bg-[var(--bg-inset)] border-r border-[var(--border-default)] flex-col justify-between p-4 shrink-0 h-full select-none relative z-20">
      <div className="space-y-6">
        <Link to="/" className="flex items-center gap-2.5 px-2.5 pt-1">
          <div className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center p-1 shrink-0">
            <img src="/trace logo.png" alt="Trace" className="w-full h-full object-contain" />
          </div>
          <span className="font-bold text-[15px] tracking-tight text-[var(--text-primary)]">
            Trace
          </span>
        </Link>

        <nav className="space-y-0.5">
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
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                  isActive
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-default)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)] font-medium border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={isActive ? 2.1 : 1.75} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        {activeProject && (
          <div className="px-3 py-2.5 rounded-lg bg-[var(--bg-surface)]/70 border border-[var(--border-default)]">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-medium">
              Active Project
            </div>
            <div className="text-xs font-semibold text-[var(--text-primary)] truncate mt-0.5">
              {activeProject.businessName}
            </div>
          </div>
        )}
        <Link
          to="/settings"
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
            pathname.startsWith('/settings')
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-default)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)] font-medium border border-transparent'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
